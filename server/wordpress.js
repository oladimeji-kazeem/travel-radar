import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import pool from './db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const cleanEnvPass = (process.env.WP_PASSWORD || 'ctKTn1$B2ktx)11qwrQdTL$e').replace(/^["']|["']$/g, '');
export const DEFAULT_WP_CONFIG = {
  url: process.env.WP_URL || 'https://travelradar.aero',
  username: process.env.WP_USERNAME || 'radardesk_sync',
  email: process.env.WP_EMAIL || 'radardesk@travelradar.aero',
  password: cleanEnvPass,
  autoSync: process.env.WP_AUTO_SYNC !== 'false',
};

/**
 * Fetch active WordPress config from system_settings DB table, falling back to .env
 */
export async function getWpConfig() {
  try {
    const [rows] = await pool.query("SELECT setting_key, setting_value FROM system_settings WHERE category = 'wordpress'");
    const map = {};
    rows.forEach(r => { map[r.setting_key] = r.setting_value; });
    return {
      url: map.wp_url || DEFAULT_WP_CONFIG.url,
      username: map.wp_username || DEFAULT_WP_CONFIG.username,
      email: map.wp_email || DEFAULT_WP_CONFIG.email,
      password: (map.wp_password || DEFAULT_WP_CONFIG.password).replace(/^["']|["']$/g, ''),
      autoSync: map.wp_auto_sync !== undefined ? map.wp_auto_sync !== 'false' : DEFAULT_WP_CONFIG.autoSync,
    };
  } catch (err) {
    return { ...DEFAULT_WP_CONFIG };
  }
}

/**
 * Helper to escape XML special characters
 */
function escapeXml(str = '') {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Execute XML-RPC method against WordPress
 */
async function callXmlRpc(methodName, paramsArray = [], configOverride = null) {
  const cfg = configOverride || await getWpConfig();
  const xmlUrl = `${cfg.url.replace(/\/+$/, '')}/xmlrpc.php`;
  
  let paramsXml = '';
  for (const p of paramsArray) {
    if (typeof p === 'number') {
      paramsXml += `<param><value><int>${p}</int></value></param>`;
    } else if (typeof p === 'boolean') {
      paramsXml += `<param><value><boolean>${p ? 1 : 0}</boolean></value></param>`;
    } else if (typeof p === 'object' && p !== null) {
      paramsXml += `<param><value>${objectToXmlRpcValue(p)}</value></param>`;
    } else {
      paramsXml += `<param><value><string>${escapeXml(String(p))}</string></value></param>`;
    }
  }

  const xmlBody = `<?xml version="1.0"?>
<methodCall>
  <methodName>${methodName}</methodName>
  <params>
    ${paramsXml}
  </params>
</methodCall>`;

  const res = await fetch(xmlUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'text/xml',
      'User-Agent': 'RadarDesk-CMS/1.0 (+https://radardesk.travelradar.aero)'
    },
    body: xmlBody
  });

  const responseText = await res.text();

  if (!res.ok) {
    throw new Error(`WordPress XML-RPC HTTP ${res.status}: ${res.statusText}`);
  }

  if (responseText.includes('<fault>')) {
    const faultStringMatch = responseText.match(/<name>faultString<\/name>\s*<value><string>(.*?)<\/string><\/value>/s);
    const faultCodeMatch = responseText.match(/<name>faultCode<\/name>\s*<value><int>(.*?)<\/int><\/value>/s);
    const faultMsg = faultStringMatch ? faultStringMatch[1].trim() : 'Unknown WordPress XML-RPC Fault';
    const faultCode = faultCodeMatch ? faultCodeMatch[1].trim() : '-1';
    throw new Error(`WordPress Fault [${faultCode}]: ${faultMsg}`);
  }

  return responseText;
}

/**
 * Convert JS Object to XML-RPC struct / array
 */
function objectToXmlRpcValue(obj) {
  if (Array.isArray(obj)) {
    let items = '';
    for (const item of obj) {
      items += `<value>${objectToXmlRpcValue(item)}</value>`;
    }
    return `<array><data>${items}</data></array>`;
  }

  if (typeof obj === 'object' && obj !== null) {
    let members = '';
    for (const [k, v] of Object.entries(obj)) {
      if (v === undefined || v === null) continue;
      members += `<member><name>${escapeXml(k)}</name><value>${objectToXmlRpcValue(v)}</value></member>`;
    }
    return `<struct>${members}</struct>`;
  }

  if (typeof obj === 'number') {
    return `<int>${obj}</int>`;
  }
  if (typeof obj === 'boolean') {
    return `<boolean>${obj ? 1 : 0}</boolean>`;
  }
  return `<string>${escapeXml(String(obj))}</string>`;
}

/**
 * Verify WordPress connectivity and credentials
 */
export async function verifyWordPress(configOverride = null) {
  const cfg = configOverride || await getWpConfig();
  try {
    const responseXml = await callXmlRpc('wp.getUsersBlogs', [
      cfg.username,
      cfg.password
    ], cfg);

    const isAdmin = responseXml.includes('<name>isAdmin</name><value><boolean>1</boolean></value>');
    const blogNameMatch = responseXml.match(/<name>blogName<\/name><value><string>(.*?)<\/string><\/value>/);
    const blogUrlMatch = responseXml.match(/<name>url<\/name><value><string>(.*?)<\/string><\/value>/);

    return {
      success: true,
      connected: true,
      username: cfg.username,
      siteName: blogNameMatch ? blogNameMatch[1] : 'Travel Radar - Aviation News',
      siteUrl: blogUrlMatch ? blogUrlMatch[1] : cfg.url,
      isAdmin,
      autoSync: cfg.autoSync,
    };
  } catch (err) {
    console.error('[WordPress Verify Error]', err.message);
    return {
      success: false,
      connected: false,
      username: cfg.username,
      error: err.message,
      siteUrl: cfg.url,
      autoSync: cfg.autoSync,
    };
  }
}

/**
 * Publish or update an article on live WordPress
 */
export async function syncArticleToWordPress(article, options = {}, configOverride = null) {
  if (!article || !article.title) {
    throw new Error('Article object with title is required for WordPress sync');
  }

  const cfg = configOverride || await getWpConfig();

  const {
    id,
    title,
    slug,
    content = '',
    excerpt = '',
    category_name,
    categories = [],
    image_url,
    image_credit,
    seo_title,
    seo_description,
    seo_keywords,
    author_name,
    wp_post_id
  } = article;

  // Build taxonomy lists
  const categoryTerms = [];
  if (category_name) categoryTerms.push(category_name);
  if (Array.isArray(categories)) {
    categories.forEach(c => {
      if (typeof c === 'string') categoryTerms.push(c);
      else if (c?.name) categoryTerms.push(c.name);
    });
  }
  // Default to Aviation / News if empty
  if (categoryTerms.length === 0) {
    categoryTerms.push('Aviation News');
  }

  // Format custom fields for Yoast SEO & RadarDesk Attribution
  const customFields = [
    { key: '_yoast_wpseo_title', value: seo_title || title },
    { key: '_yoast_wpseo_metadesc', value: seo_description || excerpt || title },
    { key: '_yoast_wpseo_focuskw', value: seo_keywords || '' },
    { key: 'radardesk_article_id', value: String(id || '') },
    { key: 'radardesk_synced_at', value: new Date().toISOString() },
  ];

  if (author_name) {
    customFields.push({ key: 'radardesk_author_name', value: author_name });
  }
  if (image_credit) {
    customFields.push({ key: 'featured_image_credit', value: image_credit });
  }

  // Build standard post payload for WordPress
  const postContent = {
    post_type: 'post',
    post_status: options.status || 'publish',
    post_title: title,
    post_name: slug || '',
    post_content: content,
    post_excerpt: excerpt || '',
    terms_names: {
      category: categoryTerms,
      post_tag: (seo_keywords ? seo_keywords.split(',').map(k => k.trim()) : ['Travel Radar'])
    },
    custom_fields: customFields
  };

  try {
    let targetPostId = wp_post_id;

    if (targetPostId) {
      // Update existing WordPress post
      await callXmlRpc('wp.editPost', [
        1, // blog_id
        cfg.username,
        cfg.password,
        parseInt(targetPostId),
        postContent
      ], cfg);
      console.log(`[WordPress] Updated existing post #${targetPostId}: "${title}"`);
    } else {
      // Create new WordPress post
      const createResponseXml = await callXmlRpc('wp.newPost', [
        1, // blog_id
        cfg.username,
        cfg.password,
        postContent
      ], cfg);

      const idMatch = createResponseXml.match(/<value>\s*<string>(\d+)<\/string>\s*<\/value>/i) || 
                      createResponseXml.match(/<string>(\d+)<\/string>/i);
      if (!idMatch) {
        throw new Error('WordPress did not return a valid post ID upon creation');
      }
      targetPostId = parseInt(idMatch[1]);
      console.log(`[WordPress] Created new live post #${targetPostId}: "${title}"`);
    }

    // Compute live URL on travelradar.aero
    const finalSlug = slug || `article-${targetPostId}`;
    const livePostUrl = `${cfg.url.replace(/\/+$/, '')}/${finalSlug}/`;

    return {
      success: true,
      wp_post_id: targetPostId,
      wp_post_url: livePostUrl,
      title,
      synced_at: new Date().toISOString(),
    };
  } catch (err) {
    console.error(`[WordPress Sync Failed] "${title}":`, err.message);
    return {
      success: false,
      error: err.message,
      title,
      wp_post_id: wp_post_id || null,
    };
  }
}

export default {
  getWpConfig,
  verifyWordPress,
  syncArticleToWordPress,
  DEFAULT_WP_CONFIG,
};

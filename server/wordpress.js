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
 * Convert JS Object to XML-RPC struct / array / base64
 */
function objectToXmlRpcValue(obj) {
  if (obj && typeof obj === 'object' && typeof obj.__xmlrpc_base64 === 'string') {
    return `<base64>${obj.__xmlrpc_base64}</base64>`;
  }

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
 * Decode basic XML entities
 */
function unescapeXml(str = '') {
  return String(str)
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#039;/g, "'")
    .replace(/&amp;/g, '&');
}

// In-memory cache of WordPress users (15-minute TTL)
let wpUsersCache = { fetchedAt: 0, users: [] };

/**
 * Fetch ALL WordPress users (paginating wp.getUsers + merging wp.getAuthors for admin accounts)
 * and match by email (primary), display_name/username (secondary), or email local-part (fallback).
 */
export async function findWordPressAuthorId(authorEmail, authorName, configOverride = null) {
  const rawEmail = (authorEmail || '').trim();
  const rawName = (authorName || '').trim();
  const emailNorm = (rawEmail || (rawName.includes('@') ? rawName : '')).toLowerCase();
  const nameNorm = rawName.toLowerCase();
  if (!emailNorm && !nameNorm) return null;

  const cfg = configOverride || await getWpConfig();

  try {
    const now = Date.now();
    if (now - wpUsersCache.fetchedAt > 15 * 60 * 1000 || wpUsersCache.users.length === 0) {
      const userMap = new Map();

      const parseStructs = (xml) => {
        const list = [];
        const structRegex = /<struct>([\s\S]*?)<\/struct>/g;
        let m;
        while ((m = structRegex.exec(xml)) !== null) {
          const block = m[1];
          const getField = (field) => {
            const fm = block.match(new RegExp(`<name>${field}<\\/name>\\s*<value>\\s*<(?:string|int)>(.*?)<\\/(?:string|int)>\\s*<\\/value>`, 's'));
            return fm ? unescapeXml(fm[1].trim()) : '';
          };
          const uid = parseInt(getField('user_id'), 10);
          if (!Number.isNaN(uid)) {
            list.push({
              user_id: uid,
              username: (getField('username') || getField('user_login')).toLowerCase(),
              email: getField('email').toLowerCase(),
              display_name: getField('display_name').toLowerCase(),
            });
          }
        }
        return list;
      };

      // 1. Paginate ALL users via wp.getUsers (without who:'authors' which misses contributors/custom roles)
      const pageSize = 500;
      for (let offset = 0; offset < 5000; offset += pageSize) {
        const xml = await callXmlRpc('wp.getUsers', [
          1,
          cfg.username,
          cfg.password,
          { number: pageSize, offset },
          ['user_id', 'username', 'email', 'display_name']
        ], cfg);
        const pageUsers = parseStructs(xml);
        if (pageUsers.length === 0) break;
        for (const u of pageUsers) {
          userMap.set(u.user_id, u);
        }
        // Stop once a page returns significantly fewer than pageSize (note: WP may hide a few admin rows per page)
        if (pageUsers.length < pageSize - 25) break;
      }

      // 2. Also merge wp.getAuthors() so administrator accounts hidden from editor-level wp.getUsers are still resolvable
      try {
        const authorsXml = await callXmlRpc('wp.getAuthors', [
          1,
          cfg.username,
          cfg.password
        ], cfg);
        const authors = parseStructs(authorsXml);
        for (const a of authors) {
          if (!userMap.has(a.user_id)) {
            userMap.set(a.user_id, a);
          } else {
            const existing = userMap.get(a.user_id);
            if (!existing.display_name && a.display_name) existing.display_name = a.display_name;
            if (!existing.username && a.username) existing.username = a.username;
          }
        }
      } catch (authErr) {
        console.warn('[WordPress] wp.getAuthors merge warning:', authErr.message);
      }

      const users = Array.from(userMap.values());
      wpUsersCache = { fetchedAt: now, users };
      console.log(`[WordPress] Cached ${users.length} total WordPress user accounts for author attribution.`);
    }

    // 1. Exact email match (highest priority)
    if (emailNorm) {
      const byEmail = wpUsersCache.users.find(u => u.email && u.email === emailNorm);
      if (byEmail) {
        console.log(`[WordPress] Matched author email "${emailNorm}" -> WP user_id #${byEmail.user_id} (${byEmail.display_name})`);
        return byEmail.user_id;
      }
    }

    // 2. Exact display_name, username, or normalized username (e.g. "luke willmoth" -> "luke.willmoth")
    if (nameNorm) {
      const nameDot = nameNorm.replace(/\s+/g, '.');
      const byName = wpUsersCache.users.find(
        u => (u.display_name && u.display_name === nameNorm) ||
             (u.username && (
               u.username === nameNorm ||
               u.username === nameDot ||
               u.username.replace(/[._-]+/g, ' ').trim() === nameNorm
             ))
      );
      if (byName) {
        console.log(`[WordPress] Matched author name "${rawName}" -> WP user_id #${byName.user_id} (${byName.display_name})`);
        return byName.user_id;
      }
    }

    // 3. Fallback: match email local-part (e.g. "john.doe@travelradar.aero" -> "john.doe" or "john doe")
    if (emailNorm && emailNorm.includes('@')) {
      const localPart = emailNorm.split('@')[0];
      const localSpaced = localPart.replace(/[._-]+/g, ' ').trim();
      const byLocal = wpUsersCache.users.find(
        u => u.username === localPart ||
             u.username === localSpaced ||
             u.display_name === localSpaced ||
             u.display_name === localPart
      );
      if (byLocal) {
        console.log(`[WordPress] Matched author email prefix "${localPart}" -> WP user_id #${byLocal.user_id} (${byLocal.display_name})`);
        return byLocal.user_id;
      }
    }

    console.warn(`[WordPress] No WP author match for email="${authorEmail || ''}", name="${authorName || ''}" (searched ${wpUsersCache.users.length} WP accounts)`);
    return null;
  } catch (err) {
    console.warn('[WordPress Author Lookup Warning]', err.message);
    return null;
  }
}

/**
 * Download an image (URL or base64 data URI) and upload it to WordPress Media Library via wp.uploadFile
 */
export async function uploadImageToWordPress(imageUrl, meta = {}, configOverride = null) {
  if (!imageUrl || typeof imageUrl !== 'string') return null;
  const trimmed = imageUrl.trim();
  if (!trimmed) return null;

  const cfg = configOverride || await getWpConfig();

  try {
    let buffer;
    let mimeType = 'image/jpeg';
    let ext = 'jpg';

    if (trimmed.startsWith('data:image/')) {
      const match = trimmed.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/s);
      if (!match) {
        throw new Error('Invalid base64 image data URI');
      }
      mimeType = match[1].toLowerCase();
      buffer = Buffer.from(match[2], 'base64');
    } else if (/^https?:\/\//i.test(trimmed)) {
      const res = await fetch(trimmed, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; RadarDesk-CMS/1.0; +https://radardesk.travelradar.aero)',
          'Accept': 'image/*,*/*;q=0.8',
        },
      });
      if (!res.ok) {
        throw new Error(`Failed to download featured image (HTTP ${res.status})`);
      }
      const ct = (res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
      if (ct.startsWith('image/')) {
        mimeType = ct;
      } else if (/\.png(\?|$)/i.test(trimmed)) {
        mimeType = 'image/png';
      } else if (/\.webp(\?|$)/i.test(trimmed)) {
        mimeType = 'image/webp';
      } else if (/\.gif(\?|$)/i.test(trimmed)) {
        mimeType = 'image/gif';
      }
      buffer = Buffer.from(await res.arrayBuffer());
    } else {
      return null;
    }

    if (!buffer || buffer.length === 0) {
      throw new Error('Downloaded image is empty');
    }

    const mimeToExt = {
      'image/jpeg': 'jpg',
      'image/jpg': 'jpg',
      'image/png': 'png',
      'image/webp': 'webp',
      'image/gif': 'gif',
    };
    ext = mimeToExt[mimeType] || 'jpg';

    const safeSlug = (meta.slug || 'featured-image')
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'featured-image';
    const fileName = `${safeSlug}-${Date.now()}.${ext}`;

    const uploadXml = await callXmlRpc('wp.uploadFile', [
      1,
      cfg.username,
      cfg.password,
      {
        name: fileName,
        type: mimeType,
        bits: { __xmlrpc_base64: buffer.toString('base64') },
        overwrite: true,
      }
    ], cfg);

    const idMatch = uploadXml.match(/<name>id<\/name>\s*<value>\s*<(?:string|int)>(\d+)<\/(?:string|int)>\s*<\/value>/i);
    const urlMatch = uploadXml.match(/<name>url<\/name>\s*<value>\s*<string>(.*?)<\/string>\s*<\/value>/i);

    if (!idMatch) {
      throw new Error('WordPress wp.uploadFile did not return an attachment ID');
    }

    const attachmentId = parseInt(idMatch[1], 10);
    const uploadedUrl = urlMatch ? unescapeXml(urlMatch[1].trim()) : null;
    console.log(`[WordPress] Uploaded featured image "${fileName}" -> attachment #${attachmentId}`);

    // Populate attachment caption (credit) & alt text in WP Media Library if provided
    if (meta.credit || meta.alt) {
      try {
        const attachmentUpdate = {};
        if (meta.credit) {
          attachmentUpdate.post_excerpt = meta.credit.startsWith('©') ? meta.credit : `© ${meta.credit}`;
        }
        if (meta.alt) {
          attachmentUpdate.custom_fields = [
            { key: '_wp_attachment_image_alt', value: meta.alt }
          ];
        }
        await callXmlRpc('wp.editPost', [
          1,
          cfg.username,
          cfg.password,
          attachmentId,
          attachmentUpdate
        ], cfg);
      } catch (metaErr) {
        console.warn('[WordPress] Non-fatal attachment metadata warning:', metaErr.message);
      }
    }

    return { attachmentId, url: uploadedUrl };
  } catch (err) {
    console.warn(`[WordPress Featured Image Upload Warning] (${trimmed}):`, err.message);
    return null;
  }
}

/**
 * Convert inline RadarDesk/Quill image + italic caption paragraphs into native WordPress [caption] shortcodes
 */
export function transformBodyCaptionsForWordPress(html = '') {
  if (!html || typeof html !== 'string') return html;

  const cleanCaptionText = (rawInner) => {
    // Strip HTML tags (like <em>, <i>, <span>) and normalize whitespace
    const text = rawInner
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    // Convert RadarDesk " • Photo: Credit" or "Photo: Credit" to Travel Radar WP style "© Credit"
    return text
      .replace(/\s*[•·|]\s*Photo:\s*/i, ' © ')
      .replace(/^Photo:\s*/i, '© ');
  };

  const buildWpCaption = (imgTag, captionRaw, alignHint = 'aligncenter') => {
    const captionText = cleanCaptionText(captionRaw);
    if (!captionText) return `<p>${imgTag}</p>`;

    // Determine alignment from image style or hint
    let align = alignHint;
    if (/float:\s*left/i.test(imgTag)) align = 'alignleft';
    else if (/float:\s*right/i.test(imgTag)) align = 'alignright';

    // Extract numeric width if present, default to 1200 (required by WP [caption] shortcode)
    const widthAttrMatch = imgTag.match(/\bwidth=["']?(\d+)["']?/i);
    const width = widthAttrMatch ? widthAttrMatch[1] : '1200';

    // Ensure img tag has width attribute and clean inline margins that conflict with WP caption box
    let cleanImg = imgTag.replace(/\s*style=["'][^"']*["']/i, '');
    if (!/\bwidth=/i.test(cleanImg)) {
      cleanImg = cleanImg.replace(/\/?>$/, ` width="${width}" />`);
    }

    return `[caption id="" align="${align}" width="${width}"]${cleanImg} ${captionText}[/caption]`;
  };

  let transformed = html;

  // 0. Replace non-breaking spaces (&nbsp; / \u00A0) with normal spaces so WordPress wraps lines naturally
  //    (Quill 2 / Google Docs / Word pastes often turn every space into &nbsp;, causing random broken lines)
  transformed = transformed
    .replace(/&nbsp;|&#160;|\u00A0/gi, ' ');

  // 1. Convert <figure>...<img ...>...<figcaption>...</figcaption></figure> into WP [caption]
  transformed = transformed.replace(
    /<figure[^>]*>[\s\S]*?(<img\b[^>]*>)[\s\S]*?<figcaption[^>]*>([\s\S]*?)<\/figcaption>[\s\S]*?<\/figure>/gi,
    (_, imgTag, capInner) => buildWpCaption(imgTag, capInner, 'aligncenter')
  );

  // 2. Convert <p><img ...></p> followed by a caption <p> (data-caption="true", italic style, <em>/<i>, or Photo: credit)
  transformed = transformed.replace(
    /<p[^>]*>\s*(?:<a\b[^>]*>)?\s*(<img\b[^>]*>)\s*(?:<\/a>)?\s*<\/p>\s*(?:<p[^>]*>\s*(?:<br\s*\/?>|&nbsp;)?\s*<\/p>\s*)?<p([^>]*)>([\s\S]*?)<\/p>/gi,
    (fullMatch, imgTag, pAttrs, capInner) => {
      const trimmedInner = capInner.trim();
      const isTaggedCaption = /data-caption=["']true["']/i.test(pAttrs);
      const isItalicStyle = /font-style:\s*italic/i.test(pAttrs);
      const isEmOnly = /^<(?:em|i)\b[^>]*>[\s\S]*<\/(?:em|i)>$/i.test(trimmedInner);
      const hasPhotoCredit = /(?:^|\s|•|·)Photo:\s*/i.test(trimmedInner.replace(/<[^>]+>/g, '')) ||
                             /©/.test(trimmedInner);

      if (!isTaggedCaption && !isItalicStyle && !isEmOnly && !hasPhotoCredit) {
        return fullMatch;
      }

      let align = 'aligncenter';
      if (/text-align:\s*left/i.test(pAttrs)) align = 'alignleft';
      else if (/text-align:\s*right/i.test(pAttrs)) align = 'alignright';

      return buildWpCaption(imgTag, trimmedInner, align);
    }
  );

  // 3. Remove empty spacer paragraphs (<p></p>, <p><br></p>, <p>  </p>) that create random blank line breaks
  transformed = transformed.replace(/<p[^>]*>\s*(?:<br\s*\/?>\s*)*<\/p>/gi, '');

  return transformed;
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
    image_alt,
    seo_title,
    seo_description,
    seo_keywords,
    author_name,
    author_email,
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

  // 1. Resolve WordPress Author ID by RadarDesk email (fallback: display name)
  const wpAuthorId = await findWordPressAuthorId(author_email, author_name, cfg);

  // 2. Upload Featured Image to WordPress Media Library
  let wpThumbnailId = null;
  if (image_url) {
    const uploadedMedia = await uploadImageToWordPress(image_url, {
      slug: slug || title,
      alt: image_alt || title,
      credit: image_credit || '',
    }, cfg);
    if (uploadedMedia?.attachmentId) {
      wpThumbnailId = uploadedMedia.attachmentId;
    }
  }

  // 3. Transform inline image captions & credits into native WordPress [caption] shortcodes
  const wpFormattedContent = transformBodyCaptionsForWordPress(content);

  // 4. Parse up to 4 SEO keyphrases: #1 -> Yoast Focus Keyphrase, #2-#4 -> Yoast Related Keyphrases
  const keyphrases = (Array.isArray(seo_keywords)
    ? seo_keywords
    : String(seo_keywords || '').split(','))
    .map(k => String(k).trim())
    .filter(Boolean)
    .slice(0, 4);

  const primaryFocusKeyphrase = keyphrases[0] || '';
  const relatedKeyphrases = keyphrases.slice(1, 4);
  const yoastRelatedJson = relatedKeyphrases.length > 0
    ? JSON.stringify(relatedKeyphrases.map(keyword => ({ keyword, score: 0 })))
    : '';

  // Format custom fields for Yoast SEO & RadarDesk Attribution
  const customFields = [
    { key: '_yoast_wpseo_title', value: seo_title || title },
    { key: '_yoast_wpseo_metadesc', value: seo_description || excerpt || title },
    { key: '_yoast_wpseo_focuskw', value: primaryFocusKeyphrase },
    { key: '_yoast_wpseo_focuskeywords', value: yoastRelatedJson },
    { key: 'radardesk_article_id', value: String(id || '') },
    { key: 'radardesk_synced_at', value: new Date().toISOString() },
  ];

  if (author_name) {
    customFields.push({ key: 'radardesk_author_name', value: author_name });
  }
  if (author_email) {
    customFields.push({ key: 'radardesk_author_email', value: author_email });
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
    post_content: wpFormattedContent,
    post_excerpt: excerpt || '',
    terms_names: {
      category: categoryTerms,
      post_tag: keyphrases.length > 0 ? keyphrases : ['Travel Radar']
    },
    custom_fields: customFields
  };

  if (wpAuthorId) {
    postContent.post_author = wpAuthorId;
  }
  if (wpThumbnailId) {
    postContent.post_thumbnail = wpThumbnailId;
  }

  try {
    let targetPostId = wp_post_id;

    if (targetPostId) {
      // Attach existing meta IDs so wp.editPost updates Yoast fields in-place instead of duplicating them
      try {
        const existingPostXml = await callXmlRpc('wp.getPost', [
          1,
          cfg.username,
          cfg.password,
          parseInt(targetPostId),
          ['custom_fields']
        ], cfg);
        const existingMetaIds = new Map();
        const cfRegex = /<struct>[\s\S]*?<name>id<\/name>\s*<value>\s*<(?:string|int)>(\d+)<\/(?:string|int)>\s*<\/value>[\s\S]*?<name>key<\/name>\s*<value>\s*<string>(.*?)<\/string>\s*<\/value>[\s\S]*?<\/struct>/g;
        let cm;
        while ((cm = cfRegex.exec(existingPostXml)) !== null) {
          const metaKey = unescapeXml(cm[2].trim());
          if (!existingMetaIds.has(metaKey)) {
            existingMetaIds.set(metaKey, cm[1]);
          }
        }
        postContent.custom_fields = customFields.map(cf =>
          existingMetaIds.has(cf.key) ? { id: existingMetaIds.get(cf.key), ...cf } : cf
        );
      } catch (metaLookupErr) {
        console.warn('[WordPress] Existing meta lookup note:', metaLookupErr.message);
      }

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
      wp_author_id: wpAuthorId,
      wp_thumbnail_id: wpThumbnailId,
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
  findWordPressAuthorId,
  uploadImageToWordPress,
  transformBodyCaptionsForWordPress,
  syncArticleToWordPress,
  DEFAULT_WP_CONFIG,
};

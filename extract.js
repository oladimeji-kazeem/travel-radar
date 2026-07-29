import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';

const SUPABASE_URL = 'https://itxpykysekpbxzxdlyfy.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Iml0eHB5a3lzZWtwYnh6eGRseWZ5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQ3MTE2NzksImV4cCI6MjA5MDI4NzY3OX0.Cabhz0LLDlF-2ZxyGXXDgR9ONHOVNHI-aepCTAoqs5c';

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

function escapeSql(str) {
  if (str === null || str === undefined) return 'NULL';
  if (typeof str === 'boolean') return str ? 'true' : 'false';
  if (typeof str === 'number') return str;
  return `'${str.replace(/'/g, "''")}'`;
}

async function extractData() {
  console.log('Fetching categories...');
  const { data: categories, error: catError } = await supabase.from('categories').select('*');
  if (catError) {
    console.error('Error fetching categories:', catError);
    return;
  }

  console.log(`Fetched ${categories.length} categories.`);

  console.log('Fetching articles...');
  const { data: articles, error: artError } = await supabase.from('articles').select('*');
  if (artError) {
    console.error('Error fetching articles:', artError);
    return;
  }

  console.log(`Fetched ${articles.length} articles.`);

  let sql = '';
  
  if (categories && categories.length > 0) {
      sql += '-- Insert categories\n';
      // First delete the default seeded categories so we don't get unique constraint errors
      sql += 'DELETE FROM public.categories;\n\n';
      for (const cat of categories) {
        sql += `INSERT INTO public.categories (id, name, slug, description, created_at) VALUES (${escapeSql(cat.id)}, ${escapeSql(cat.name)}, ${escapeSql(cat.slug)}, ${escapeSql(cat.description)}, ${escapeSql(cat.created_at)});\n`;
      }
      sql += '\n';
  }

  if (articles && articles.length > 0) {
      sql += '-- Insert articles\n';
      for (const art of articles) {
        const views = Math.floor(Math.random() * 15000); // Generate random views for seed
        sql += `INSERT INTO public.articles (id, title, slug, excerpt, content, image_url, category_id, author_id, author_name, is_published, published_at, created_at, updated_at, views) VALUES (${escapeSql(art.id)}, ${escapeSql(art.title)}, ${escapeSql(art.slug)}, ${escapeSql(art.excerpt)}, ${escapeSql(art.content)}, ${escapeSql(art.image_url)}, ${escapeSql(art.category_id)}, ${escapeSql(art.author_id)}, ${escapeSql(art.author_name)}, ${escapeSql(art.is_published)}, ${escapeSql(art.published_at)}, ${escapeSql(art.created_at)}, ${escapeSql(art.updated_at)}, ${views});\n`;
      }
      sql += '\n';
  }

  fs.writeFileSync('seed_data.sql', sql);
  console.log('Data extraction complete. Saved to seed_data.sql');
}

extractData();

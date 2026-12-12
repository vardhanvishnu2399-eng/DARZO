-- DARZO Example Catalog Seed Data for Supabase
-- Run after 0001_initial_schema.sql

insert into public.categories (id, name, slug, description, artwork, sort_order, is_active)
values
  ('11111111-1111-4111-8111-111111111101', 'Fresh Milk', 'fresh-milk', 'Farm-chilled A2, cow, and buffalo milk delivered before breakfast.', 'milk', 1, true),
  ('11111111-1111-4111-8111-111111111102', 'Curd & Buttermilk', 'curd-buttermilk', 'Thick matka curd, probiotic dahi, and spiced masala chaas.', 'curd', 2, true),
  ('11111111-1111-4111-8111-111111111103', 'Paneer & Tofu', 'paneer', 'Soft, non-crumbly malai paneer pressed fresh every morning.', 'paneer', 3, true),
  ('11111111-1111-4111-8111-111111111104', 'Bilona Ghee', 'ghee', 'Slow-simmered cultured A2 cow ghee with rich grainy aroma.', 'ghee', 4, true),
  ('11111111-1111-4111-8111-111111111105', 'Butter & Cheese', 'butter-cheese', 'Cultured white makhan, table butter, and artisanal mozzarella.', 'butter', 5, true),
  ('11111111-1111-4111-8111-111111111106', 'Milk Sweets', 'milk-sweets', 'Traditional peda, kalakand, malai barfi, and rasmalai made from pure milk.', 'sweets', 6, true)
on conflict (slug) do nothing;

insert into public.products (id, category_id, name, slug, short_tag, description, origin_note, shelf_life, artwork, image_url, is_featured, is_best_seller, is_organic, rating)
values
  ('22222222-2222-4222-8222-222222222201', '11111111-1111-4111-8111-111111111101', 'DARZO A2 Desi Cow Milk', 'darzo-a2-desi-cow-milk', 'Glass-bottle chilled', 'Unblended Gir & Sahiwal A2 cow milk chilled within 45 minutes of milking at our partner farms.', 'Chittoor & Tirupati Partner Farms', '48 hours refrigerated (0–4°C)', 'milk', '/images/products/a2-milk.jpg', true, true, true, 4.9),
  ('22222222-2222-4222-8222-222222222202', '11111111-1111-4111-8111-111111111101', 'Full Cream Farm Buffalo Milk', 'full-cream-buffalo-milk', 'Thick malai layer', 'Naturally creamy, high-fat farm buffalo milk ideal for thick homemade curd and desserts.', 'Rayalaseema Dairy Collective', '48 hours refrigerated', 'milk', '/images/products/buffalo-milk.jpg', false, true, false, 4.8),
  ('22222222-2222-4222-8222-222222222203', '11111111-1111-4111-8111-111111111102', 'Creamy Matka Set Curd', 'creamy-matka-set-curd', 'Probiotic live culture', 'Slow-set in small batches using heirloom live cultures for a velvety scoopable texture.', 'DARZO Fresh Creamery', '4 days refrigerated', 'curd', '/images/products/matka-curd.jpg', true, true, true, 4.9),
  ('22222222-2222-4222-8222-222222222204', '11111111-1111-4111-8111-111111111102', 'Roasted Jeera Masala Chaas', 'roasted-jeera-masala-chaas', 'Chilled & refreshing', 'Churned from fresh farm curd and seasoned with roasted cumin and Himalayan pink salt.', 'DARZO Fresh Creamery', '3 days refrigerated', 'buttermilk', '/images/products/masala-chaas.jpg', false, false, false, 4.7),
  ('22222222-2222-4222-8222-222222222205', '11111111-1111-4111-8111-111111111103', 'Soft Fresh Malai Paneer', 'soft-fresh-malai-paneer', 'Zero citric acid', 'Coagulated gently with organic sour whey for pillow-soft paneer cubes.', 'Morning Batch Pressed', '5 days refrigerated', 'paneer', '/images/products/malai-paneer.jpg', true, true, true, 4.9),
  ('22222222-2222-4222-8222-222222222206', '11111111-1111-4111-8111-111111111104', 'Vedic Bilona A2 Cow Ghee', 'vedic-bilona-a2-cow-ghee', 'Danedar & aromatic', 'Churned from whole-milk A2 curd in wooden bilona churners and slow-clarified.', 'Small-Batch Brass Kettle', '9 months ambient', 'ghee', '/images/products/bilona-ghee.jpg', true, true, true, 5.0),
  ('22222222-2222-4222-8222-222222222207', '11111111-1111-4111-8111-111111111105', 'Hand-Churned White Makhan', 'hand-churned-white-makhan', 'Unsalted cultured butter', 'Whipped fresh from cultured malai every morning with zero added salt.', 'DARZO Fresh Creamery', '10 days refrigerated', 'butter', '/images/products/white-makhan.jpg', false, false, true, 4.8),
  ('22222222-2222-4222-8222-222222222208', '11111111-1111-4111-8111-111111111105', 'Artisanal Buffalo Mozzarella', 'artisanal-buffalo-mozzarella', 'Stretchy & milky', 'Hand-stretched fresh mozzarella packed in light brine for clean dairy flavor.', 'Craft Cheese Room', '7 days refrigerated', 'cheese', '/images/products/mozzarella.jpg', true, false, false, 4.7),
  ('22222222-2222-4222-8222-222222222209', '11111111-1111-4111-8111-111111111106', 'Royal Kesar Milk Peda', 'royal-kesar-milk-peda', 'Slow-reduced khoya', 'Crafted from pure farm milk slow-reduced and infused with Kashmiri saffron.', 'DARZO Sweet Kitchen', '6 days refrigerated', 'sweets', '/images/products/milk-peda.jpg', true, true, true, 4.9),
  ('22222222-2222-4222-8222-222222222210', '11111111-1111-4111-8111-111111111106', 'Juicy Milk Kalakand', 'juicy-milk-kalakand', 'Soft & grainy', 'Delicate caramelized milk cake prepared fresh daily with pistachio slivers.', 'DARZO Sweet Kitchen', '4 days refrigerated', 'sweets', '/images/products/kalakand.jpg', false, true, false, 4.8)
on conflict (slug) do nothing;

insert into public.product_variants (product_id, label, weight_grams, price, mrp, stock, sku)
values
  ('22222222-2222-4222-8222-222222222201', '500 ml', 500, 46, 52, 42, 'DRZ-A2-500'),
  ('22222222-2222-4222-8222-222222222201', '1 L', 1000, 88, 98, 28, 'DRZ-A2-1000'),
  ('22222222-2222-4222-8222-222222222202', '500 ml', 500, 42, 45, 35, 'DRZ-BUF-500'),
  ('22222222-2222-4222-8222-222222222202', '1 L', 1000, 80, 86, 19, 'DRZ-BUF-1000'),
  ('22222222-2222-4222-8222-222222222203', '400 g', 400, 55, 62, 30, 'DRZ-CRD-400'),
  ('22222222-2222-4222-8222-222222222203', '800 g', 800, 102, 118, 14, 'DRZ-CRD-800'),
  ('22222222-2222-4222-8222-222222222204', '250 ml', 250, 28, 35, 48, 'DRZ-CHS-250'),
  ('22222222-2222-4222-8222-222222222205', '200 g', 200, 98, 112, 24, 'DRZ-PAN-200'),
  ('22222222-2222-4222-8222-222222222205', '500 g', 500, 235, 265, 11, 'DRZ-PAN-500'),
  ('22222222-2222-4222-8222-222222222206', '250 ml', 250, 425, 475, 18, 'DRZ-GHE-250'),
  ('22222222-2222-4222-8222-222222222206', '500 ml', 500, 820, 920, 9, 'DRZ-GHE-500'),
  ('22222222-2222-4222-8222-222222222207', '200 g', 200, 165, 185, 15, 'DRZ-BUT-200'),
  ('22222222-2222-4222-8222-222222222208', '200 g', 200, 210, 240, 12, 'DRZ-MOZ-200'),
  ('22222222-2222-4222-8222-222222222209', '250 g', 250, 195, 220, 25, 'DRZ-PED-250'),
  ('22222222-2222-4222-8222-222222222209', '500 g', 500, 375, 420, 16, 'DRZ-PED-500'),
  ('22222222-2222-4222-8222-222222222210', '250 g', 250, 185, 210, 20, 'DRZ-KAL-250')
on conflict (sku) do nothing;

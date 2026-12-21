import { supabase } from "./supabaseClient.js";

// Every public read goes through here. If Supabase is not configured the site
// still renders (empty) instead of crashing.
const run = async (q, fallback) => {
  if (!supabase) return fallback;
  const { data, error } = await q;
  if (error) throw error;
  return data ?? fallback;
};

const PRODUCT_SELECT =
  "*, category:categories(id,name,slug), product_images(id,image_url,alt,sort_order), product_variants(id,size,color,sku,price_override,stock), collection_products(collection_id)";

export const fetchProducts = () =>
  run(
    supabase
      ?.from("products")
      .select(PRODUCT_SELECT)
      .eq("published", true)
      .eq("archived", false)
      .order("created_at", { ascending: false }),
    [],
  );

export const fetchProduct = (slug) =>
  run(
    supabase
      ?.from("products")
      .select(PRODUCT_SELECT)
      .eq("slug", slug)
      .eq("published", true)
      .eq("archived", false)
      .maybeSingle(),
    null,
  );

export const fetchCategories = () =>
  run(
    supabase
      ?.from("categories")
      .select("*")
      .eq("published", true)
      .order("sort_order"),
    [],
  );

export const fetchCollections = () =>
  run(
    supabase
      ?.from("collections")
      .select("*")
      .eq("published", true)
      .order("sort_order"),
    [],
  );

// One request instead of two: the page and its visible sections come back together.
export const fetchPage = async (slug) => {
  const page = await run(
    supabase
      ?.from("pages")
      .select("*, sections:page_sections(*)")
      .eq("slug", slug)
      .eq("published", true)
      .eq("sections.visible", true)
      .order("sort_order", {
        referencedTable: "sections",
        foreignTable: "sections",
      })
      .maybeSingle(),
    null,
  );
  if (!page) return null;
  return { ...page, sections: page.sections ?? [] };
};

export const fetchSettings = async () => {
  const rows = await run(
    supabase?.from("site_settings").select("key,value").eq("is_public", true),
    [],
  );
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
};

export const fetchNav = () =>
  run(
    supabase
      ?.from("nav_items")
      .select("*")
      .eq("visible", true)
      .order("sort_order"),
    [],
  );

export const fetchTheme = async () => {
  const rows = await run(
    supabase?.from("theme_settings").select("token,value"),
    [],
  );
  return Object.fromEntries(rows.map((r) => [r.token, r.value]));
};

export const fetchAnimation = async () => {
  const [settingsRows, images] = await Promise.all([
    run(supabase?.from("animation_settings").select("settings").limit(1), []),
    run(
      supabase
        ?.from("animation_images")
        .select("*")
        .eq("enabled", true)
        .order("sort_order"),
      [],
    ),
  ]);
  return { settings: settingsRows[0]?.settings ?? {}, images };
};

export const fetchDeliveryZones = () =>
  run(
    supabase
      ?.from("delivery_zones")
      .select("*")
      .eq("active", true)
      .order("region"),
    [],
  );

export const fetchReviews = (productId) =>
  run(
    supabase
      ?.from("reviews")
      .select("*")
      .eq("product_id", productId)
      .eq("approved", true)
      .order("created_at", { ascending: false }),
    [],
  );

// Effective price of a variant (server recalculates at checkout; this is display only).
export const variantPrice = (product, variant) =>
  Number(variant?.price_override ?? product.price);
export const inStock = (product) =>
  (product.product_variants ?? []).some((v) => v.stock > 0);

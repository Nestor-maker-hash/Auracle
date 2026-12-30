import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedPerson } from "@/lib/supabase/authenticated-person";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function str(value: unknown, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}
function safeHttps(value: string) {
  if (!value) return true;
  try { return new URL(value).protocol === "https:"; } catch { return false; }
}

export async function GET() {
  const { user, personId } = await getAuthenticatedPerson();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (!personId) return NextResponse.json({ error: "Person identity is not provisioned yet." }, { status: 409 });
  const admin = createAdminClient();
  const [{ data: profile, error: profileError }, { data: sections, error: sectionsError }, { data: products, error: productsError }] = await Promise.all([
    admin.from("person_public_profiles").select("slug,display_name,headline,bio,location_label,avatar_url,cover_image_url,cover_palette,experience_summary,experience_level,availability,skills,interests,languages,services,products,work_preferences,portfolio_url,website_url,vendor_enabled,is_published,allow_matching,allow_message_requests").eq("person_id", personId).maybeSingle(),
    admin.from("person_presence_sections").select("id,section_type,title,body,items,sort_order,is_public").eq("person_id", personId).order("sort_order"),
    admin.from("vendor_products").select("id,name,description,category,image_url,image_urls,price,currency,availability,delivery_details,specifications,is_published,created_at,updated_at").eq("vendor_person_id", personId).order("updated_at", { ascending: false }),
  ]);
  if (profileError || sectionsError || productsError) return NextResponse.json({ error: "Unable to load your presence." }, { status: 500 });
  return NextResponse.json({ profile, sections: sections ?? [], products: products ?? [] });
}

export async function PATCH(request: NextRequest) {
  const { user, personId } = await getAuthenticatedPerson();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (!personId) return NextResponse.json({ error: "Person identity is not provisioned yet." }, { status: 409 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 }); }
  if (!record(body) || typeof body.action !== "string") return NextResponse.json({ error: "A valid action is required." }, { status: 400 });
  const admin = createAdminClient();

  if (body.action === "vendor_enable") {
    if (typeof body.enabled !== "boolean") return NextResponse.json({ error: "Invalid vendor setting." }, { status: 400 });
    const { data: existingProfile } = await admin.from("person_public_profiles").select("person_id").eq("person_id", personId).maybeSingle();
    if (!existingProfile) return NextResponse.json({ error: "Save your identity details before enabling the vendor showcase." }, { status: 409 });
    const { error } = await admin.from("person_public_profiles").update({ vendor_enabled: body.enabled }).eq("person_id", personId);
    if (error) return NextResponse.json({ error: "Unable to update vendor access." }, { status: 500 });
    return NextResponse.json({ ok: true, vendor_enabled: body.enabled });
  }

  if (body.action === "sections_save_all") {
    if (!Array.isArray(body.sections) || body.sections.length > 50) return NextResponse.json({ error: "Save between 0 and 50 sections." }, { status: 400 });
    const clean = [];
    for (const item of body.sections) {
      if (!record(item)) return NextResponse.json({ error: "One of the sections is invalid." }, { status: 400 });
      const title = str(item.title, 120);
      if (!title || !["text", "list", "links", "projects"].includes(String(item.section_type))) return NextResponse.json({ error: "Every section needs a title and valid type." }, { status: 400 });
      clean.push({ section_type: item.section_type, title, body: str(item.body, 5000), items: Array.isArray(item.items) ? item.items.slice(0, 50).map((value) => str(value, 500)).filter(Boolean) : [], sort_order: clean.length, is_public: item.is_public !== false });
    }
    const { data, error } = await admin.rpc("auracle_replace_presence_sections", { p_person_id: personId, p_sections: clean });
    if (error) return NextResponse.json({ error: "Unable to save all sections. No partial section changes were applied." }, { status: 500 });
    return NextResponse.json({ sections: data ?? [] });
  }

  if (body.action === "section_save") {
    const title = str(body.title, 120);
    const sectionType = body.section_type;
    const sectionId = typeof body.id === "string" ? body.id : undefined;
    const bodyText = str(body.body, 5000);
    const items = Array.isArray(body.items) ? body.items.slice(0, 50).map((item) => str(item, 500)).filter(Boolean) : [];
    if (!title || !["text", "list", "links", "projects"].includes(String(sectionType))) {
      return NextResponse.json({ error: "Add a title and choose a valid section type." }, { status: 400 });
    }
    const row = { person_id: personId, title, section_type: sectionType, body: bodyText, items, sort_order: Number.isInteger(body.sort_order) ? Number(body.sort_order) : 0, is_public: body.is_public !== false };
    const query = sectionId
      ? admin.from("person_presence_sections").update(row).eq("id", sectionId).eq("person_id", personId)
      : admin.from("person_presence_sections").insert(row);
    const { data, error } = await query.select("id,section_type,title,body,items,sort_order,is_public").single();
    if (error || !data) return NextResponse.json({ error: "Unable to save this section." }, { status: 500 });
    return NextResponse.json({ section: data });
  }

  if (body.action === "section_delete") {
    if (typeof body.id !== "string") return NextResponse.json({ error: "Section ID is required." }, { status: 400 });
    const { error } = await admin.from("person_presence_sections").delete().eq("id", body.id).eq("person_id", personId);
    if (error) return NextResponse.json({ error: "Unable to delete this section." }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  if (body.action === "section_reorder") {
    if (!Array.isArray(body.ids) || body.ids.length > 50 || body.ids.some((id) => typeof id !== "string")) return NextResponse.json({ error: "Invalid section order." }, { status: 400 });
    for (const [index, id] of body.ids.entries()) {
      const { error } = await admin.from("person_presence_sections").update({ sort_order: index }).eq("id", id).eq("person_id", personId);
      if (error) return NextResponse.json({ error: "Unable to update section order." }, { status: 500 });
    }
    return NextResponse.json({ ok: true });
  }

  if (body.action === "products_save") {
    const { data: profile } = await admin.from("person_public_profiles").select("vendor_enabled").eq("person_id", personId).maybeSingle();
    if (!profile?.vendor_enabled) return NextResponse.json({ error: "Product showcases are available only to vendor-enabled accounts." }, { status: 403 });
    if (!Array.isArray(body.products) || body.products.length < 1 || body.products.length > 40) return NextResponse.json({ error: "Add between 1 and 40 products per batch." }, { status: 400 });
    const rows: Record<string, unknown>[] = [];
    for (const item of body.products) {
      if (!record(item)) return NextResponse.json({ error: "One of the product entries is invalid." }, { status: 400 });
      const name = str(item.name, 160), imageUrls = Array.isArray(item.image_urls) ? item.image_urls.slice(0, 20).map((url) => str(url, 1000)).filter(Boolean) : (str(item.image_url, 1000) ? [str(item.image_url, 1000)] : []), imageUrl = imageUrls[0] ?? "";
      const price = item.price === "" || item.price === null || item.price === undefined ? null : Number(item.price);
      if (!name || (price !== null && (!Number.isFinite(price) || price < 0)) || imageUrls.some((url) => !safeHttps(url))) return NextResponse.json({ error: "Every product needs a name and valid price and HTTPS image URLs." }, { status: 400 });
      rows.push({ vendor_person_id: personId, name, description: str(item.description, 4000), category: str(item.category, 100), image_url: imageUrl, image_urls: imageUrls, price, currency: str(item.currency, 3).toUpperCase() || "NGN", availability: ["available","limited","out_of_stock","made_to_order","unknown"].includes(String(item.availability)) ? item.availability : "unknown", delivery_details: str(item.delivery_details, 1000), is_published: item.is_published === true, specifications: {} });
    }
    const { data, error } = await admin.from("vendor_products").insert(rows).select("id,name,description,category,image_url,image_urls,price,currency,availability,delivery_details,specifications,is_published");
    if (error || !data) return NextResponse.json({ error: "Unable to save this product batch." }, { status: 500 });
    return NextResponse.json({ products: data, count: data.length });
  }

  if (body.action === "product_save" || body.action === "product_delete") {
    const { data: profile } = await admin.from("person_public_profiles").select("vendor_enabled").eq("person_id", personId).maybeSingle();
    if (!profile?.vendor_enabled) return NextResponse.json({ error: "Product showcases are available only to vendor-enabled accounts." }, { status: 403 });
    if (body.action === "product_delete") {
      if (typeof body.id !== "string") return NextResponse.json({ error: "Product ID is required." }, { status: 400 });
      const { error } = await admin.from("vendor_products").delete().eq("id", body.id).eq("vendor_person_id", personId);
      if (error) return NextResponse.json({ error: "Unable to delete this product." }, { status: 500 });
      return NextResponse.json({ ok: true });
    }
    const name = str(body.name, 160);
    const imageUrls = Array.isArray(body.image_urls) ? body.image_urls.slice(0, 20).map((url) => str(url, 1000)).filter(Boolean) : (str(body.image_url, 1000) ? [str(body.image_url, 1000)] : []), imageUrl = imageUrls[0] ?? "";
    const price = body.price === "" || body.price === null || body.price === undefined ? null : Number(body.price);
    if (!name || (price !== null && (!Number.isFinite(price) || price < 0)) || imageUrls.some((url) => !safeHttps(url))) return NextResponse.json({ error: "Check the product name, price and HTTPS image URLs." }, { status: 400 });
    const row = {
      vendor_person_id: personId, name, description: str(body.description, 4000), category: str(body.category, 100),
      image_url: imageUrl, image_urls: imageUrls, price, currency: str(body.currency, 3).toUpperCase() || "NGN",
      availability: ["available","limited","out_of_stock","made_to_order","unknown"].includes(String(body.availability)) ? body.availability : "unknown",
      delivery_details: str(body.delivery_details, 1000), is_published: body.is_published === true,
      specifications: record(body.specifications) ? body.specifications : {},
    };
    const query = typeof body.id === "string"
      ? admin.from("vendor_products").update(row).eq("id", body.id).eq("vendor_person_id", personId)
      : admin.from("vendor_products").insert(row);
    const { data, error } = await query.select("id,name,description,category,image_url,price,currency,availability,delivery_details,specifications,is_published").single();
    if (error || !data) return NextResponse.json({ error: "Unable to save this product." }, { status: 500 });
    return NextResponse.json({ product: data });
  }

  return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
}

"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ArrowDown, ArrowUp, ExternalLink, Eye, Plus, Save, Store, Trash2 } from "lucide-react";

type Section = { id: string; section_type: "text" | "list" | "links" | "projects"; title: string; body: string; items: string[]; sort_order: number; is_public: boolean };
type Product = { id: string; name: string; description: string; category: string; image_url: string; image_urls: string[]; price: number | null; currency: string; availability: string; delivery_details: string; is_published: boolean };
type Profile = { slug: string; display_name: string; headline: string; bio: string; location_label: string; cover_image_url: string; cover_palette: string; vendor_enabled: boolean; is_published: boolean; allow_matching: boolean; allow_message_requests: boolean; experience_summary: string; experience_level: string; availability: string; skills: string[]; interests: string[]; languages: string[]; services: string[]; products: string[]; work_preferences: string[]; portfolio_url: string; website_url: string };

const blankProfile: Profile = { slug: "", display_name: "", headline: "", bio: "", location_label: "", cover_image_url: "", cover_palette: "emerald-glass", vendor_enabled: false, is_published: false, allow_matching: false, allow_message_requests: true, experience_summary: "", experience_level: "", availability: "", skills: [], interests: [], languages: [], services: [], products: [], work_preferences: [], portfolio_url: "", website_url: "" };
const blankSection: Omit<Section, "id" | "sort_order"> = { section_type: "text", title: "", body: "", items: [], is_public: true };
const blankProduct = { name: "", description: "", category: "", image_url: "", image_urls: [] as string[], price: "", currency: "NGN", availability: "available", delivery_details: "", is_published: false };

export default function PresencePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile>(blankProfile);
  const savedProfile = useRef<Profile>(blankProfile);
  const [sections, setSections] = useState<Section[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [sectionDraft, setSectionDraft] = useState(blankSection);
  const [productDraft, setProductDraft] = useState(blankProduct);
  const [batchProducts, setBatchProducts] = useState([{ ...blankProduct }]);
  const [editingSection, setEditingSection] = useState("");
  const [editingProduct, setEditingProduct] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function load() {
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/presence", { cache: "no-store" });
      if (response.status === 401) { router.replace("/login"); return; }
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to load your presence.");
      try {
        const cleanupResponse = await fetch("/api/profile/retire-photo", { method: "POST" });
        const cleanup = await cleanupResponse.json();
        if (!cleanupResponse.ok) setNotice(cleanup.error || "Legacy profile-photo cleanup could not finish.");
        else if (cleanup.removed > 0) setNotice("Legacy profile photos removed.");
      } catch {
        setNotice("Legacy profile-photo cleanup will retry the next time you open the builder.");
      }
      const loadedProfile = { ...blankProfile, ...(data.profile ?? {}) } as Profile;
      setProfile(loadedProfile);
      savedProfile.current = loadedProfile;
      setSections(data.sections ?? []);
      setProducts(data.products ?? []);
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to load your presence."); }
    finally { setLoading(false); }
  }
  useEffect(() => {
    const supabase = createClient();
    void supabase.auth.getSession().then(({ data }) => {
      if (!data.session) router.replace("/login");
      else void load();
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  async function action(payload: Record<string, unknown>) {
    setSaving(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/presence", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to save changes.");
      if (data.section) setSections((current) => editingSection ? current.map((item) => item.id === data.section.id ? data.section : item) : [...current, data.section].sort((a,b)=>a.sort_order-b.sort_order));
      if (data.product) setProducts((current) => editingProduct ? current.map((item) => item.id === data.product.id ? data.product : item) : [data.product, ...current]);
      setNotice("Saved.");
      return data;
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to save changes."); return null; }
    finally { setSaving(false); }
  }

  async function uploadPresenceImage(file: File, field: "cover_image_url") {
    const supportedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    if (!supportedTypes.includes(file.type) || file.size > 8 * 1024 * 1024) { setError("Cover photos must be JPEG, PNG, WebP or GIF files under 8 MB. HEIC and AVIF are not supported yet."); return; }
    setSaving(true); setError(""); setNotice("");
    try {
      const supabase = createClient();
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error("Sign in again to upload a photo.");
      const extension = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
      const path = `${auth.user.id}/${field}-${Date.now()}.${extension}`;
      const { error: uploadError } = await supabase.storage.from("auracle-presence-media").upload(path, file, { upsert: true, contentType: file.type });
      if (uploadError) throw uploadError;
      const { data } = supabase.storage.from("auracle-presence-media").getPublicUrl(path);
      setProfile((current) => ({ ...current, [field]: data.publicUrl }));
      setNotice("Photo uploaded. Save your profile to publish the change.");
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to upload photo."); }
    finally { setSaving(false); }
  }

  async function uploadProductImages(files: FileList | null, target: "batch" | "edit", index = 0) {
    if (!files?.length) return;
    const selected = Array.from(files);
    if (selected.some((file) => !file.type.startsWith("image/") || file.size > 8 * 1024 * 1024)) {
      setError("Every product image must be an image under 8 MB."); return;
    }
    setSaving(true); setError(""); setNotice("");
    try {
      const supabase = createClient();
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error("Sign in again to upload product images.");
      const urls: string[] = [];
      for (const file of selected) {
        const extension = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
        const path = `${auth.user.id}/products/${crypto.randomUUID()}.${extension}`;
        const { error: uploadError } = await supabase.storage.from("auracle-presence-media").upload(path, file, { upsert: false, contentType: file.type });
        if (uploadError) throw uploadError;
        urls.push(supabase.storage.from("auracle-presence-media").getPublicUrl(path).data.publicUrl);
      }
      const append = (current: string[]) => [...(current ?? []), ...urls];
      if (target === "edit") setProductDraft((current) => ({ ...current, image_urls: append(current.image_urls), image_url: current.image_url || urls[0] }));
      else setBatchProducts((items) => items.map((item, i) => i === index ? { ...item, image_urls: append(item.image_urls), image_url: item.image_url || urls[0] } : item));
      setNotice(`${urls.length} product image${urls.length === 1 ? "" : "s"} uploaded. Each image now has its own editable URL field.`);
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to upload product images."); }
    finally { setSaving(false); }
  }

  async function saveProfile(publish = profile.is_published) {
    setSaving(true); setError(""); setNotice("");
    try {
      const changedFields = Object.fromEntries(Object.entries(profile).filter(([key, value]) => key !== "vendor_enabled" && JSON.stringify(value) !== JSON.stringify(savedProfile.current[key as keyof Profile])));
      const response = await fetch("/api/profile", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...changedFields, is_published: publish, allow_matching: profile.allow_matching }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to save profile.");
      const saved = { ...profile, ...data.profile } as Profile;
      setProfile(saved);
      savedProfile.current = saved;
      setNotice(publish ? "Your presence is published." : "Draft saved.");
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to save profile."); }
    finally { setSaving(false); }
  }

  function saveSectionDraft() {
    if (!sectionDraft.title.trim()) return;
    const next = editingSection
      ? sections.map((section) => section.id === editingSection ? { ...section, ...sectionDraft } : section)
      : [...sections, { id: crypto.randomUUID(), ...sectionDraft, sort_order: sections.length }];
    setSections(next.map((section, index) => ({ ...section, sort_order: index })));
    setSectionDraft(blankSection);
    setEditingSection("");
    setNotice("Section added to your draft. Save all sections to apply it.");
  }

  async function saveAllSections() {
    setSaving(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/presence", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "sections_save_all", sections: sections.map(({ id, ...section }, index) => ({ ...section, sort_order: index })) }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to save all sections.");
      setSections(data.sections ?? []);
      setNotice("All sections saved together.");
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to save all sections."); }
    finally { setSaving(false); }
  }
  async function saveProductsBatch() {
    const ready = batchProducts.filter((item) => item.name.trim());
    if (!ready.length) { setError("Add a name to at least one product."); return; }
    const data = await action({ action: "products_save", products: ready.map((item) => ({ ...item, price: item.price === "" ? null : Number(item.price) })) });
    if (data) { setBatchProducts([{ ...blankProduct }]); await load(); }
  }
  async function saveProduct() {
    const data = await action({ action: "product_save", ...(editingProduct ? { id: editingProduct } : {}), ...productDraft, price: productDraft.price === "" ? null : Number(productDraft.price) });
    if (data) { setProductDraft(blankProduct); setEditingProduct(""); await load(); }
  }
  async function moveSection(index: number, delta: number) {
    const next = [...sections]; const target = index + delta;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    setSections(next.map((section, position) => ({ ...section, sort_order: position })));
    setNotice("Order changed in your draft. Save all sections to apply it.");
  }

  if (loading) return <main className="presence-page"><p>Loading your presence…</p></main>;

  return (
    <main className="presence-page">
      <header className="presence-topbar"><Link href="/" className="presence-brand">AURACLE</Link><nav><Link href="/settings/agents">AI agent connections</Link><Link href="/login">Account</Link></nav></header>
      <div className="presence-layout">
        <section className="presence-intro">
          <p className="eyebrow">YOUR PUBLIC PRESENCE</p>
          <h1>Build your corner of the internet.</h1>
          <p>Create a profile, portfolio or website from sections you control. Publish when you are ready. AI agents can discover only the information you make public and discoverable.</p>
          <div className="presence-actions"><button onClick={()=>void saveProfile(true)} disabled={saving || !profile.display_name.trim()}><Eye size={15}/> Publish presence</button><button className="secondary" onClick={()=>void saveProfile(false)} disabled={saving}><Save size={15}/> Save draft</button>{profile.is_published && profile.slug && <Link href={`/p/${profile.slug}`} target="_blank"><ExternalLink size={14}/> View public site</Link>}</div>
          <div className="presence-state">{profile.is_published ? "Published" : "Private draft"} · {profile.allow_matching ? "Included in people discovery" : "Not included in people discovery"}</div>
        </section>

        <section className="presence-card">
          <div className="presence-card-heading"><div><h2>Your identity</h2><p>The foundation for your profile, portfolio and website.</p></div></div>
          <div className="presence-form-grid">
            <label>Display name<input value={profile.display_name} onChange={(e)=>setProfile({...profile,display_name:e.target.value})} placeholder="Your name or business name"/></label>
            <label>Website address<input value={profile.slug} onChange={(e)=>setProfile({...profile,slug:e.target.value.toLowerCase().replace(/[^a-z0-9-]/g,"")})} placeholder="your-name"/></label>
            <label className="wide">Headline<input value={profile.headline} onChange={(e)=>setProfile({...profile,headline:e.target.value})} placeholder="What you do or what your business is known for"/></label>
            <label className="wide">About<textarea rows={4} value={profile.bio} onChange={(e)=>setProfile({...profile,bio:e.target.value})} placeholder="Introduce yourself, your work, your story…"/></label>
            <label>Location<input value={profile.location_label} onChange={(e)=>setProfile({...profile,location_label:e.target.value})} placeholder="City, region or remote"/></label>
          </div>
          <div className="presence-photo-editor">
            <div className="presence-photo-heading"><div><h3>Cover photo</h3><p>Use HTTPS image links. Your cover photo sits beneath the selected glass treatment.</p></div></div>
            <div className="presence-form-grid">
              <label>Cover photo<input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={(e)=>{const file=e.target.files?.[0];if(file)void uploadPresenceImage(file,"cover_image_url");}}/><input aria-label="Cover photo URL" value={profile.cover_image_url} onChange={(e)=>setProfile({...profile,cover_image_url:e.target.value})} placeholder="Or paste an HTTPS image URL"/></label>
              <label>Cover colour palette<select value={profile.cover_palette || "emerald-glass"} onChange={(e)=>setProfile({...profile,cover_palette:e.target.value})}><option value="emerald-glass">Emerald glass (default)</option><option value="forest-glass">Forest glass</option><option value="midnight-glass">Midnight glass</option><option value="rose-glass">Rose glass</option><option value="sand-glass">Sand glass</option></select></label>
            </div>
            <div className={"presence-cover-preview " + (profile.cover_palette || "emerald-glass")} style={profile.cover_image_url ? { backgroundImage: "linear-gradient(115deg, rgba(5,45,29,.58), rgba(8,65,42,.2)), url(\"" + profile.cover_image_url.replace(/[\"\\\\]/g, "") + "\")" } : undefined}>
              <div className="presence-cover-glass"><span>YOUR COVER</span><strong>{profile.display_name || "Your name or brand"}</strong><small>{profile.headline || "A space that represents your work."}</small></div>
            </div>
          </div>
          <label className="presence-check"><input type="checkbox" checked={profile.allow_matching} onChange={(e)=>setProfile({...profile,allow_matching:e.target.checked})}/> Let AI agents discover my published profile for relevant people searches.</label>
          <label className="presence-check"><input type="checkbox" checked={profile.allow_message_requests} onChange={(e)=>setProfile({...profile,allow_message_requests:e.target.checked})}/> Allow people and AI agents to send me message requests.</label><p className="presence-hint">Publishing and discovery are separate. Turning discovery off keeps your published website visible but removes it from people-search results. Turning off message requests prevents new enquiries.</p>
        </section>

        <section className="presence-card">
          <div className="presence-card-heading"><div><h2>Build your pages</h2><p>Add, edit and arrange sections in a draft, then save the entire set together.</p></div><span>{sections.length} sections</span></div>
          <div className="presence-section-list">
            {sections.map((section,index)=><article className="presence-section-item" key={section.id}>
              <div><strong>{section.title}</strong><p>{section.section_type} · {section.is_public ? "Public" : "Hidden"} · {section.body.slice(0,100) || section.items.join(", ").slice(0,100)}</p></div>
              <div className="presence-row-actions"><button aria-label="Move section up" onClick={()=>void moveSection(index,-1)} disabled={index===0}><ArrowUp size={14}/></button><button aria-label="Move section down" onClick={()=>void moveSection(index,1)} disabled={index===sections.length-1}><ArrowDown size={14}/></button><button onClick={()=>{setEditingSection(section.id);setSectionDraft({section_type:section.section_type,title:section.title,body:section.body,items:section.items??[],is_public:section.is_public});}} >Edit</button><button aria-label="Delete section" onClick={()=>{setSections((current)=>current.filter((item)=>item.id!==section.id).map((item,index)=>({...item,sort_order:index})));setNotice("Section removed from your draft. Save all sections to apply it.");}}><Trash2 size={14}/></button></div>
            </article>)}
            {!sections.length && <p className="presence-empty">Your custom sections will appear here. Add a story, project, service, gallery or any other content.</p>}
          </div>
          <div className="presence-editor">
            <h3>{editingSection ? "Edit section" : "Add a section"}</h3>
            <div className="presence-form-grid">
              <label>Section title<input value={sectionDraft.title} onChange={(e)=>setSectionDraft({...sectionDraft,title:e.target.value})} placeholder="Projects, My story, What I offer…"/></label>
              <label>Section type<select value={sectionDraft.section_type} onChange={(e)=>setSectionDraft({...sectionDraft,section_type:e.target.value as Section["section_type"]})}><option value="text">Text</option><option value="list">List</option><option value="projects">Projects</option><option value="links">Links</option></select></label>
              <label className="wide">Description<textarea rows={3} value={sectionDraft.body} onChange={(e)=>setSectionDraft({...sectionDraft,body:e.target.value})} placeholder="Describe this part of your work…"/></label>
              <label className="wide">Items (one per line)<textarea rows={3} value={sectionDraft.items.join("\n")} onChange={(e)=>setSectionDraft({...sectionDraft,items:e.target.value.split("\n").map(x=>x.trim()).filter(Boolean).slice(0,50)})} placeholder="Project one&#10;Project two&#10;Certification…"/></label>
            </div>
            <label className="presence-check"><input type="checkbox" checked={sectionDraft.is_public} onChange={(e)=>setSectionDraft({...sectionDraft,is_public:e.target.checked})}/> Show this section publicly</label>
            <div className="presence-actions"><button onClick={saveSectionDraft} disabled={!sectionDraft.title.trim()}><Plus size={15}/> {editingSection ? "Update draft section" : "Add to draft"}</button>{editingSection && <button className="secondary" onClick={()=>{setEditingSection("");setSectionDraft(blankSection);}}>Cancel edit</button>}<button className="secondary" onClick={()=>void saveAllSections()} disabled={saving}>{saving ? "Saving all…" : "Save all sections"}</button></div>
          </div>
        </section>

        <section className="presence-card">
          <div className="presence-card-heading"><div><h2>Vendor showcase</h2><p>Product showcasing is available only to vendor-enabled accounts.</p></div><Store size={19}/></div>
          <label className="presence-check"><input type="checkbox" checked={profile.vendor_enabled} onChange={async(e)=>{const enabled=e.target.checked;const result=await action({action:"vendor_enable",enabled});if(result)setProfile({...profile,vendor_enabled:enabled});}}/> Enable vendor product showcase</label>
          {!profile.vendor_enabled ? <p className="presence-hint">Turn this on to create a public catalogue of products you sell. Personal profiles do not display product catalogues.</p> : <>
            <div className="presence-section-list">{products.map((product)=><article className="presence-section-item" key={product.id}>
              <div><strong>{product.name}</strong><p>{product.category || "Uncategorised"} · {product.price === null ? "Price on request" : `${product.currency} ${product.price}`} · {product.is_published ? "Published" : "Draft"}</p></div>
              <div className="presence-row-actions"><button onClick={()=>{setEditingProduct(product.id);setProductDraft({name:product.name,description:product.description,category:product.category,image_url:product.image_url,image_urls:product.image_urls?.length ? product.image_urls : (product.image_url ? [product.image_url] : []),price:product.price===null?"":String(product.price),currency:product.currency,availability:product.availability,delivery_details:product.delivery_details,is_published:product.is_published});}}>Edit</button><button onClick={async()=>{await action({action:"product_delete",id:product.id});await load();}} aria-label="Delete product"><Trash2 size={14}/></button></div>
            </article>)}</div>
            {!editingProduct && <div className="presence-editor"><div className="presence-photo-heading"><div><h3>Add multiple products</h3><p>Prepare several catalogue items and save them together.</p></div><button type="button" className="presence-row-add" onClick={()=>setBatchProducts((items)=>[...items,{...blankProduct}])}><Plus size={14}/> Add another</button></div>
              {batchProducts.map((item,index)=><div className="presence-batch-product" key={index}><div className="presence-batch-heading"><strong>Product {index+1}</strong>{batchProducts.length>1&&<button type="button" onClick={()=>setBatchProducts((items)=>items.filter((_,i)=>i!==index))}>Remove</button>}</div><div className="presence-form-grid">
                <label>Product name<input value={item.name} onChange={(e)=>setBatchProducts((items)=>items.map((x,i)=>i===index?{...x,name:e.target.value}:x))} placeholder="Product name"/></label>
                <label>Category<input value={item.category} onChange={(e)=>setBatchProducts((items)=>items.map((x,i)=>i===index?{...x,category:e.target.value}:x))} placeholder="Category"/></label>
                <label className="wide">Description<textarea rows={2} value={item.description} onChange={(e)=>setBatchProducts((items)=>items.map((x,i)=>i===index?{...x,description:e.target.value}:x))}/></label>
                <label className="wide">Select product images<input type="file" accept="image/*" multiple onChange={(e)=>{void uploadProductImages(e.target.files,"batch",index);e.currentTarget.value="";}}/><small>Select several images together. Each uploaded image gets its own editable field below.</small></label>
                {(item.image_urls ?? []).map((url,imageIndex)=><label key={imageIndex}>Image {imageIndex+1} URL<input value={url} onChange={(e)=>setBatchProducts((items)=>items.map((x,i)=>i===index?{...x,image_urls:x.image_urls.map((v,j)=>j===imageIndex?e.target.value:v),image_url:imageIndex===0?e.target.value:x.image_url}:x))} placeholder="HTTPS image URL"/><button type="button" className="presence-row-add" onClick={()=>setBatchProducts((items)=>items.map((x,i)=>i===index?{...x,image_urls:x.image_urls.filter((_,j)=>j!==imageIndex),image_url:x.image_urls.filter((_,j)=>j!==imageIndex)[0] ?? ""}:x))}>Remove image</button></label>)} 
                {!item.image_urls?.length && <label>Image URL (HTTPS)<input value={item.image_url} onChange={(e)=>setBatchProducts((items)=>items.map((x,i)=>i===index?{...x,image_url:e.target.value,image_urls:e.target.value?[e.target.value]:[]}:x))} placeholder="https://…"/></label>}
                <label>Price<input type="number" min="0" step="0.01" value={item.price} onChange={(e)=>setBatchProducts((items)=>items.map((x,i)=>i===index?{...x,price:e.target.value}:x))} placeholder="Optional"/></label>
                <label>Currency<input value={item.currency} maxLength={3} onChange={(e)=>setBatchProducts((items)=>items.map((x,i)=>i===index?{...x,currency:e.target.value.toUpperCase()}:x))}/></label>
                <label>Availability<select value={item.availability} onChange={(e)=>setBatchProducts((items)=>items.map((x,i)=>i===index?{...x,availability:e.target.value}:x))}><option value="available">Available</option><option value="limited">Limited</option><option value="out_of_stock">Out of stock</option><option value="made_to_order">Made to order</option><option value="unknown">Unknown</option></select></label>
                <label className="wide">Delivery details<input value={item.delivery_details} onChange={(e)=>setBatchProducts((items)=>items.map((x,i)=>i===index?{...x,delivery_details:e.target.value}:x))} placeholder="Delivery areas, collection or shipping…"/></label></div>
                <label className="presence-check"><input type="checkbox" checked={item.is_published} onChange={(e)=>setBatchProducts((items)=>items.map((x,i)=>i===index?{...x,is_published:e.target.checked}:x))}/> Publish this product</label></div>)}
              <div className="presence-actions"><button onClick={()=>void saveProductsBatch()} disabled={saving || !batchProducts.some((item)=>item.name.trim())}><Save size={15}/>{saving?"Saving…":`Save ${batchProducts.filter((item)=>item.name.trim()).length || ""} products`}</button></div></div>}
            {editingProduct && <div className="presence-editor"><h3>Edit product</h3><div className="presence-form-grid">
              <label>Product name<input value={productDraft.name} onChange={(e)=>setProductDraft({...productDraft,name:e.target.value})} placeholder="Product name"/></label>
              <label>Category<input value={productDraft.category} onChange={(e)=>setProductDraft({...productDraft,category:e.target.value})} placeholder="Category"/></label>
              <label className="wide">Description<textarea rows={3} value={productDraft.description} onChange={(e)=>setProductDraft({...productDraft,description:e.target.value})}/></label>
              <label className="wide">Select product images<input type="file" accept="image/*" multiple onChange={(e)=>{void uploadProductImages(e.target.files,"edit");e.currentTarget.value="";}}/><small>Select several images together. Each uploaded image gets its own editable field below.</small></label>
              {(productDraft.image_urls ?? []).map((url,imageIndex)=><label key={imageIndex}>Image {imageIndex+1} URL<input value={url} onChange={(e)=>setProductDraft((current)=>({...current,image_urls:current.image_urls.map((v,j)=>j===imageIndex?e.target.value:v),image_url:imageIndex===0?e.target.value:current.image_url}))} placeholder="HTTPS image URL"/><button type="button" className="presence-row-add" onClick={()=>setProductDraft((current)=>({...current,image_urls:current.image_urls.filter((_,j)=>j!==imageIndex),image_url:current.image_urls.filter((_,j)=>j!==imageIndex)[0] ?? ""}))}>Remove image</button></label>)}
              {!productDraft.image_urls?.length && <label>Image URL (HTTPS)<input value={productDraft.image_url} onChange={(e)=>setProductDraft({...productDraft,image_url:e.target.value,image_urls:e.target.value?[e.target.value]:[]})} placeholder="https://…"/></label>}
              <label>Price<input type="number" min="0" step="0.01" value={productDraft.price} onChange={(e)=>setProductDraft({...productDraft,price:e.target.value})} placeholder="Optional"/></label>
              <label>Currency<input value={productDraft.currency} maxLength={3} onChange={(e)=>setProductDraft({...productDraft,currency:e.target.value.toUpperCase()})}/></label>
              <label>Availability<select value={productDraft.availability} onChange={(e)=>setProductDraft({...productDraft,availability:e.target.value})}><option value="available">Available</option><option value="limited">Limited</option><option value="out_of_stock">Out of stock</option><option value="made_to_order">Made to order</option><option value="unknown">Unknown</option></select></label>
              <label className="wide">Delivery details<input value={productDraft.delivery_details} onChange={(e)=>setProductDraft({...productDraft,delivery_details:e.target.value})} placeholder="Delivery areas, collection or shipping…"/></label>
            </div>
            <label className="presence-check"><input type="checkbox" checked={productDraft.is_published} onChange={(e)=>setProductDraft({...productDraft,is_published:e.target.checked})}/> Publish this product</label>
            <div className="presence-actions"><button onClick={()=>void saveProduct()} disabled={saving || !productDraft.name.trim()}><Save size={15}/>{saving?"Saving…":"Save product"}</button>{editingProduct&&<button className="secondary" onClick={()=>{setEditingProduct("");setProductDraft(blankProduct);}}>Cancel edit</button>}</div>
            </div>}
          </>}
        </section>
        {error && <p className="presence-error" role="alert">{error}</p>}{notice && <p className="presence-success" role="status">{notice}</p>}
        <footer className="presence-footer">Your content is yours. Publish only what you want to share. Auracle does not independently verify product availability or profile claims.</footer>
      </div>
    </main>
  );
}

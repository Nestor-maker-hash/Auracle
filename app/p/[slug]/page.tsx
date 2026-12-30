import Link from "next/link";
import PublicProfileMessageButton from "@/components/public-profile-message-button";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type PublicProfile = {
  person_id: string; slug: string; display_name: string; headline: string; bio: string;
  location_label: string; avatar_url?: string; cover_image_url?: string; cover_palette?: string; experience_summary: string; experience_level: string; availability: string; skills: string[];
  interests: string[]; languages: string[]; services: string[]; products: string[];
  work_preferences: string[]; portfolio_url: string; website_url: string; vendor_enabled?: boolean; allow_message_requests?: boolean;
};

function TagList({ title, items }: { title: string; items: string[] }) {
  if (!items?.length) return null;
  return <section className="public-profile-section"><h2>{title}</h2><div className="public-profile-tags">{items.map((item) => <span key={item}>{item}</span>)}</div></section>;
}

export default async function PublicProfilePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const admin = createAdminClient();
  const { data } = await admin.from("person_public_profiles")
    .select("person_id,slug,display_name,headline,bio,location_label,avatar_url,cover_image_url,cover_palette,experience_summary,experience_level,availability,skills,interests,languages,services,products,work_preferences,portfolio_url,website_url,vendor_enabled,allow_message_requests")
    .eq("slug", slug).eq("is_published", true).maybeSingle();
  if (!data) notFound();
  const profile = data as PublicProfile;
  const [{ data: sections }, { data: products }] = await Promise.all([
    admin.from("person_presence_sections").select("id,section_type,title,body,items").eq("person_id", profile.person_id).eq("is_public", true).order("sort_order"),
    profile.vendor_enabled ? admin.from("vendor_products").select("id,name,description,category,image_url,image_urls,price,currency,availability,delivery_details").eq("vendor_person_id", profile.person_id).eq("is_published", true).order("created_at", { ascending: false }) : Promise.resolve({ data: [] }),
  ]);

  return (
    <main className="public-profile-page">
      {profile.vendor_enabled && <header className="market-topbar">
        <Link className="market-logo" href="/" aria-label="Auracle home"><span>A</span></Link>
        <div className="market-top-actions">
          <span className="market-store-count" aria-label={`${products?.length ?? 0} products in store`}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h18l-1.5 12h-15L3 9Z M5 9l2-6h10l2 6 M9 9a3 3 0 0 0 6 0" /></svg><small>{products?.length ?? 0}</small></span>
          <Link className="market-sell-button" href="/presence"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h18l-1.5 12h-15L3 9Z M5 9l2-6h10l2 6" /></svg>Start Selling</Link>
          <Link className="market-icon-button" href="/presence" aria-label="Profile"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg></Link>
          <span className="market-icon-button market-cart" aria-label="Cart"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h2l2.2 11.2a2 2 0 0 0 2 1.6h8.7a2 2 0 0 0 1.9-1.4L22 8H6"/><circle cx="10" cy="21" r="1"/><circle cx="18" cy="21" r="1"/></svg><i>0</i></span>
        </div>
      </header>}
      {!profile.vendor_enabled && <header className="public-profile-brand"><Link href="/">AURACLE</Link><span>PUBLIC PROFILE</span></header>}
      <article className={`public-profile-card public-profile-card--${profile.cover_palette || "emerald-glass"}`}>
        <div className="public-profile-cover" style={profile.cover_image_url ? { backgroundImage: `url("${profile.cover_image_url.replace(/["\\]/g, "")}")` } : undefined}>
          {profile.cover_image_url && <a className="public-profile-cover-expand" href={profile.cover_image_url} target="_blank" rel="noreferrer" aria-label="Open full-size cover photo" />}
          <div className="public-profile-cover-glass"><p className="eyebrow">AURACLE MEMBER</p><h1>{profile.display_name}</h1>{profile.headline && <p>{profile.headline}</p>}</div>
          {profile.avatar_url && <a className="public-profile-avatar-link" href={profile.avatar_url} target="_blank" rel="noreferrer" aria-label="Open full-size profile photo"><img className="public-profile-avatar" src={profile.avatar_url} alt={`${profile.display_name} profile`} /></a>}
        </div>
        {profile.allow_message_requests !== false && <PublicProfileMessageButton recipientPersonId={profile.person_id} displayName={profile.display_name} />}
        {profile.location_label && <p className="public-profile-location">{profile.location_label}</p>}
        {profile.bio && <section className="public-profile-section"><h2>About</h2><p>{profile.bio}</p></section>}
        {profile.experience_level && <section className="public-profile-section"><h2>Experience level</h2><p>{profile.experience_level}</p></section>}
        {profile.experience_summary && <section className="public-profile-section"><h2>Experience</h2><p>{profile.experience_summary}</p></section>}
        {profile.availability && <section className="public-profile-section"><h2>Availability</h2><p>{profile.availability}</p></section>}
        <TagList title="Skills" items={profile.skills ?? []} />
        <TagList title="Interests" items={profile.interests ?? []} />
        <TagList title="Languages" items={profile.languages ?? []} />
        <TagList title="Services" items={profile.services ?? []} />
        <TagList title="Work preferences" items={profile.work_preferences ?? []} />
        {sections?.map((section) => <section className="public-profile-section" key={section.id}><h2>{section.title}</h2>{section.body && <p>{section.body}</p>}{Array.isArray(section.items) && section.items.length > 0 && (section.section_type === "links" ? <div className="public-profile-links">{section.items.map((item: string, index: number) => { const parts = item.split("|").map((part) => part.trim()); const label = parts.length > 1 ? parts[0] : item; const raw = parts.length > 1 ? parts.slice(1).join("|") : item; let href = ""; try { href = new URL(raw.startsWith("https://") || raw.startsWith("http://") ? raw : `https://${raw}`).toString(); } catch { /* Leave invalid entries as plain text. */ } return href ? <a key={index} href={href} target="_blank" rel="noreferrer">{label}</a> : <span key={index}>{item}</span>; })}</div> : <ul className="public-profile-custom-list">{section.items.map((item: string, index: number) => <li key={index}>{item}</li>)}</ul>)}</section>)}
        {profile.vendor_enabled && products && <section className="marketplace-section" id="products">
          <div className="market-section-heading"><h2>Explore products</h2><span>{products.length} products</span></div>
          {products.length ? <div className="market-product-grid">{products.map((product) => {
            const images = product.image_urls?.length ? product.image_urls : (product.image_url ? [product.image_url] : []);
            const availability = String(product.availability ?? "Available").replaceAll("_", " ");
            return <article className="market-product-card" key={product.id}>
              <div className="market-product-image">
                {images[0] ? <img src={images[0]} alt={product.name} loading="lazy" /> : <div className="market-image-placeholder"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg></div>}
                <span className="market-stock-pill">{availability}</span>
                <button className="market-add-cart" type="button" aria-label={`Add ${product.name} to cart`}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h2l2.2 11.2a2 2 0 0 0 2 1.6h8.7a2 2 0 0 0 1.9-1.4L22 8H6"/><circle cx="10" cy="21" r="1"/><circle cx="18" cy="21" r="1"/></svg></button>
              </div>
              <div className="market-product-details">
                <div className="market-store-label"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h18l-1.5 12h-15L3 9Z M5 9l2-6h10l2 6"/></svg><span>{profile.display_name}</span></div>
                <h3 title={product.name}>{product.name}</h3>
                <p>{product.description || product.delivery_details || " "}</p>
                <strong>{product.price === null ? "Price on request" : String(product.currency) + " " + String(product.price)}</strong>
              </div>
            </article>;
          })}</div> : <p className="market-empty">No products are available yet.</p>}
        </section>}
        {(profile.portfolio_url || profile.website_url) && <section className="public-profile-section"><h2>Links</h2><div className="public-profile-links">{profile.portfolio_url && <a href={profile.portfolio_url} target="_blank" rel="noreferrer">Portfolio</a>}{profile.website_url && <a href={profile.website_url} target="_blank" rel="noreferrer">Website</a>}</div></section>}
        <footer>Shared by this member. AURACLE does not independently verify profile claims.</footer>
      </article>
      {profile.vendor_enabled && <nav className="market-bottom-nav" aria-label="Marketplace navigation">
        <a className="is-active" href="#products"><span className="market-nav-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5V21H3Z M9 21v-7h6v7"/></svg></span><small>Marketplace</small></a>
        <span><span className="market-nav-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h16v16H4z M8 8h8 M8 12h8 M8 16h5"/></svg></span><small>Orders</small></span>
        <Link className="market-nav-sell" href="/presence"><span className="market-nav-plus">+</span><small>Start Selling</small></Link>
        <span className="market-nav-cart"><span className="market-nav-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h2l2.2 11.2a2 2 0 0 0 2 1.6h8.7a2 2 0 0 0 1.9-1.4L22 8H6"/><circle cx="10" cy="21" r="1"/><circle cx="18" cy="21" r="1"/></svg><i>0</i></span><small>Cart</small></span>
        <Link href="/presence"><span className="market-nav-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg></span><small>Profile</small></Link>
      </nav>}
    </main>
  );
}

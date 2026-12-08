import { useEffect, useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { MapPin, Printer, Share2 } from 'lucide-react';
import { getProperty, getPublicProperties, isLoggedIn, trackPropertyView } from '../services/storageService';
import { useApp } from '../context/AppContext';
import { formatPrice, safeUrl } from '../utils/contact';
import { videoEmbed } from '../utils/video';
import PropertyGallery from '../components/PropertyGallery';
import InquiryForm from '../components/InquiryForm';
import FavoriteButton from '../components/FavoriteButton';
import WhatsAppButton from '../components/WhatsAppButton';
import CallButton from '../components/CallButton';
import PropertyGrid from '../components/PropertyGrid';
import EmptyState from '../components/EmptyState';
import { useJsonLd, useNoIndex, useSeo } from '../hooks/useSeo';
export default function PropertyDetail() {
  const { id = '' } = useParams();
  const { settings: s, notify } = useApp();
  const p = useMemo(() => getProperty(id), [id]);
  useSeo(p ? `${p.title} in ${p.area}, ${p.city}` : 'Property not found', p ? (p.shortDescription || p.description).slice(0, 158) : undefined, p?.images[0]);
  useJsonLd('crumbs', p ? { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://futurepropertyagency.com/' },
    { '@type': 'ListItem', position: 2, name: 'Properties', item: 'https://futurepropertyagency.com/properties' },
    { '@type': 'ListItem', position: 3, name: p.title, item: `https://futurepropertyagency.com/property/${p.id}` }] } : null);
  useJsonLd('property', p ? {
    '@context': 'https://schema.org', '@type': 'RealEstateListing', name: p.title, url: `https://futurepropertyagency.com/property/${p.id}`,
    description: p.shortDescription || p.description, datePosted: p.createdAt, image: p.images.slice(0, 5),
    address: { '@type': 'PostalAddress', streetAddress: p.address, addressLocality: p.city, addressCountry: 'PK' },
    offers: { '@type': 'Offer', price: p.price, priceCurrency: 'PKR', availability: p.status === 'Available' ? 'https://schema.org/InStock' : 'https://schema.org/SoldOut' },
  } : null);
  const vid = p?.videoUrl ? videoEmbed(p.videoUrl) : null;
  useJsonLd('video', p && vid?.youtubeId ? {
    '@context': 'https://schema.org', '@type': 'VideoObject', name: p.title, description: (p.shortDescription || p.description || p.title).slice(0, 200),
    thumbnailUrl: [`https://i.ytimg.com/vi/${vid.youtubeId}/hqdefault.jpg`], uploadDate: p.updatedAt || p.createdAt, embedUrl: vid.src, contentUrl: p.videoUrl,
  } : null);
  useNoIndex(p?.status === 'Unavailable');
  useEffect(() => { if (p && p.status !== 'Unavailable') trackPropertyView(p.id); }, [p?.id]); // eslint-disable-line
  if (!p) return <div className="container"><EmptyState title="Property not found" text="This listing may have been removed." action={<Link className="btn primary" to="/properties">Browse properties</Link>} /></div>;
  const hidden = p.status === 'Unavailable';
  if (hidden && !isLoggedIn()) return <div className="container"><EmptyState title="This property is no longer available" text="Please browse our other properties, or contact us and we will help you find a match." action={<Link className="btn primary" to="/properties">Browse properties</Link>} /></div>;
  const similar = getPublicProperties().filter(x => x.id !== p.id && (x.propertyType === p.propertyType || x.area === p.area)).slice(0, 3);
  const share = async () => {
    const url = window.location.href;
    try { if (navigator.share) await navigator.share({ title: p.title, url }); else { await navigator.clipboard.writeText(url); notify('Link copied'); } } catch { /* cancelled */ }
  };
  const facts: [string, string | number][] = [['Property ID', p.id], ['Purpose', p.transactionType], ['Type', p.propertyType], ['Area', `${p.size} ${p.sizeUnit}`], ['Bedrooms', p.bedrooms || '—'], ['Bathrooms', p.bathrooms || '—'], ['Floors', p.floors], ['Parking', p.parking || '—'], ['Facing', p.facing || '—'], ['Construction', p.constructionStatus || '—'], ['Possession', p.possession || '—'], ['Status', p.status]];
  return (
    <div className="container detail">
      <div><PropertyGallery p={p} />
        <div className="card pad"><div className="row between"><div><h1>{p.title}</h1><div className="muted"><MapPin size={14} /> {p.address}</div></div><div className="price big">{formatPrice(p.price, p.priceUnit)}{p.transactionType === 'Rent' && p.securityAmount ? <div className="muted small">Security: {p.securityAmount}</div> : null}</div></div>
          {hidden && <p className="notice">Hidden from visitors (status is Unavailable). Only you can see this page. Change the status to Available to show it on the website.</p>}
          {p.isDemo && <p className="notice">SAMPLE / DEMO listing — not a real available property.</p>}
          <div className="row"><FavoriteButton id={p.id} /><button className="btn ghost" onClick={share}><Share2 size={16} />Share</button><button className="btn ghost" onClick={() => window.print()}><Printer size={16} />Print</button></div>
          <dl className="facts-grid">{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          <h2>Description</h2><p>{p.description}</p>
          {p.features.length > 0 && <><h2>Features</h2><ul className="chips">{p.features.map(f => <li key={f}>{f}</li>)}</ul></>}
          {vid && <><h2>Video</h2><div className={`vplayer${vid.vertical ? ' vertical' : ''}`}><iframe src={vid.src} title={`Video of ${p.title}`} loading="lazy" allow="accelerometer; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" /></div></>}
          <p className="row">{safeUrl(p.videoUrl) && !vid?.youtubeId && <a className="btn ghost" href={safeUrl(p.videoUrl)} target="_blank" rel="noopener noreferrer">Watch video</a>}{safeUrl(p.virtualTourUrl) && <a className="btn ghost" href={safeUrl(p.virtualTourUrl)} target="_blank" rel="noopener noreferrer">Virtual tour</a>}
            <a className="btn ghost" target="_blank" rel="noopener noreferrer" href={safeUrl(p.mapUrl) || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.address)}`}>View on map</a></p></div></div>
      <aside><div className="card pad"><h3>Contact {p.contactName || s.agencyName}</h3><p className="muted small">{s.ceo}</p><div className="row"><WhatsAppButton kind="property" property={p} /><CallButton number={p.contactPhone} className="btn primary" /></div></div>
        <InquiryForm property={p} /></aside>
      {similar.length > 0 && <section className="wide"><h2>Similar properties</h2><PropertyGrid items={similar} /></section>}
    </div>
  );
}

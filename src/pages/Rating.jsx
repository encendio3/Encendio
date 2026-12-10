import { useState } from 'react';
import { db } from '../config/firebase';
import { collection, addDoc, Timestamp, query, where, getDocs } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

const TIPOS = [
  { key: 'barra', emoji: '🍺', label: 'Barra' },
  { key: 'disco', emoji: '🪩', label: 'Disco / Club' },
  { key: 'chinchorro', emoji: '🍗', label: 'Chinchorro' },
  { key: 'musica_en_vivo', emoji: '🎵', label: 'Música en vivo' },
  { key: 'restaurante', emoji: '🍽️', label: 'Restaurante' },
  { key: 'evento', emoji: '🎉', label: 'Evento / Party' },
];

const CATS = [
  { key: 'ambiente', name: 'Ambiente', emoji: '🔥', q: '¿Cómo está el ambiente?', hint: 'La energía general del lugar',
    opts: [{l:5,n:'Encendío',d:'Esto está que arde, to el mundo está en su salsa'},{l:4,n:'Prendío',d:'Está bueno el ambiente, la gente está activa'},{l:3,n:'Tibio',d:'Está so so, ni fu ni fa'},{l:2,n:'Flojo',d:'Está medio muerto, la gente en su burbuja'},{l:1,n:'Apagao',d:'Esto está muerto, ni un alma con energía'}]},
  { key: 'espacio', name: 'Espacio', emoji: '👥', q: '¿Qué tan lleno está?', hint: 'Capacidad y comodidad del lugar',
    opts: [{l:5,n:'Encendío',d:'Esto está a tope, no cabe ni un alma más'},{l:4,n:'Prendío',d:'Lleno pero todavía te mueves sin drama'},{l:3,n:'Tibio',d:'Ni lleno ni vacío, normal normal'},{l:2,n:'Flojo',d:'Hay espacio pa bailar solo, poca gente'},{l:1,n:'Apagao',d:'Somos cuatro gatos y el bartender'}]},
  { key: 'musica', name: 'Música', emoji: '🎵', q: '¿Cómo está la música?', hint: 'Lo que está sonando esta noche',
    opts: [{l:5,n:'Encendío',d:'La música está en su punto, to el mundo en la pista'},{l:4,n:'Prendío',d:'Está sonando bien sabroso, el cuerpo se mueve solo'},{l:3,n:'Tibio',d:'Está pasable, no ofende pero tampoco convence'},{l:2,n:'Flojo',d:'Mezcla bien chipichape, no convence a nadie'},{l:1,n:'Apagao',d:'Esto está en silencio o sonando un desastre'}]},
  { key: 'parking', name: 'Parking', emoji: '🚗', q: '¿Cómo estuvo el parking?', hint: 'Facilidad para estacionar',
    opts: [{l:5,n:'Encendío',d:'Parquié cerquita, rápido y gratis'},{l:4,n:'Prendío',d:'Encontré sin dar muchas vueltas'},{l:3,n:'Tibio',d:'Tuve que caminar un chin pero encontré'},{l:2,n:'Flojo',d:'Me tardé un siglo buscando, casi me voy'},{l:1,n:'Apagao',d:'Llegué en Uber porque esto es un tapón'}]},
  { key: 'precios', name: 'Precios', emoji: '💵', q: '¿Cómo están los precios?', hint: 'Valor por lo que pagas',
    opts: [{l:5,n:'Encendío',d:'Está bien de precio, vale cada chavito'},{l:4,n:'Prendío',d:'Normal, dentro de lo que uno espera'},{l:3,n:'Tibio',d:'Un poquito caros pero se perdona'},{l:2,n:'Flojo',d:'Los precios están pasaos, caro pa lo que es'},{l:1,n:'Apagao',d:'Esto es un robo, paqueteros totales'}]},
  { key: 'servicio', name: 'Servicio en el bar', emoji: '🍹', q: '¿Cómo está el servicio?', hint: 'Qué tan fácil es pedir una bebida',
    opts: [{l:5,n:'Encendío',d:'Te atienden al momento, el trago llega volando'},{l:4,n:'Prendío',d:'Espera corta, sin changuería'},{l:3,n:'Tibio',d:'Hay que esperar un chin pero llega'},{l:2,n:'Flojo',d:'Los del bar arrollaos, tardas un chin pa que te atiendan'},{l:1,n:'Apagao',d:'Imposible pedir, te quedas con la sed y el bembe parao'}]},
];

const NIVELES = { 5: 'Encendío', 4: 'Prendío', 3: 'Tibio', 2: 'Flojo', 1: 'Apagao' };

// Detectar zona de PR basado en coordenadas del lugar
const detectarZona = (lat, lng) => {
  if (!lat || !lng) return 'Zona Metro';
  if (lat < 18.10) return 'Zona Sur';
  if (lng < -67.00) return 'Zona Noroeste';
  if (lng < -66.85) return 'Zona Oeste';
  if (lng > -65.90) return 'Zona Este';
  if (lat > 18.20 && lat < 18.35 && lng > -66.80 && lng < -66.50) return 'Zona Centro';
  if (lat > 18.25 && lng > -66.50) return 'Zona Metro';
  return 'Zona Metro';
};

// ── Check-in verificado por GPS ──────────────────────────────
const RADIO_MAX_M = 150;          // hay que estar a ≤150 m del lugar
const HORAS_ENTRE_RATINGS = 3;    // un rating por lugar cada 3 h por usuario

// Distancia en metros entre dos coordenadas (fórmula de Haversine)
const distanciaMetros = (lat1, lng1, lat2, lng2) => {
  const R = 6371000;
  const rad = (g) => (g * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLng = rad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
};

// Pide la posición actual con alta precisión (sin usar caché)
const obtenerPosicion = () => new Promise((resolve, reject) => {
  if (!navigator.geolocation) return reject(new Error('sin-gps'));
  navigator.geolocation.getCurrentPosition(resolve, reject, {
    enableHighAccuracy: true,
    timeout: 15000,
    maximumAge: 0,
  });
});

const formatoDistancia = (m) => (m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(1)} km`);

export default function Rating({ onClose, onSubmitted }) {
  const [step, setStep] = useState('location');
  const [placeName, setPlaceName] = useState('');
  const [placeId, setPlaceId] = useState('');
  const [placeZona, setPlaceZona] = useState('');
  const [placeLat, setPlaceLat] = useState(null);
  const [placeLng, setPlaceLng] = useState(null);
  const [lugares, setLugares] = useState([]);
  const [buscando, setBuscando] = useState(false);
  const [tipo, setTipo] = useState('');
  const [cur, setCur] = useState(0);
  const [sel, setSel] = useState({});
  const [saving, setSaving] = useState(false);
  const [busqueda, setBusqueda] = useState('');
  const [verificando, setVerificando] = useState(null); // id del lugar que se está verificando
  const [errorVerif, setErrorVerif] = useState('');
  const [distancia, setDistancia] = useState(null);

  const cat = CATS[cur];
  const s = sel[cat?.key];

  const detectarUbicacion = () => {
    setBuscando(true);
    if (!navigator.geolocation) {
      alert('Tu navegador no soporta geolocalización.');
      setBuscando(false);
      return;
    }
    navigator.geolocation.getCurrentPosition(pos => {
      buscarLugaresCercanos(pos.coords.latitude, pos.coords.longitude);
    }, () => {
      setBuscando(false);
      alert('No pudimos detectar tu ubicación. Busca el lugar manualmente.');
    });
  };

  const buscarLugaresCercanos = async (lat, lng) => {
    try {
      const { Place, SearchNearbyRankPreference } = await window.google.maps.importLibrary("places");
      const request = {
        fields: ["id", "displayName", "formattedAddress", "location"],
        locationRestriction: { center: { lat, lng }, radius: 500 },
        rankPreference: SearchNearbyRankPreference.POPULARITY,
        maxResultCount: 10,
      };
      const { places } = await Place.searchNearby(request);
      setBuscando(false);
      if (places && places.length > 0) {
        setLugares(places.map(p => ({
          id: p.id,
          name: p.displayName,
          address: p.formattedAddress || '',
          lat: p.location?.lat(),
          lng: p.location?.lng(),
        })));
      } else {
        setLugares([]);
      }
    } catch (e) {
      console.error(e);
      setBuscando(false);
      alert('No pudimos encontrar lugares cercanos.');
    }
  };

  const buscarManual = async () => {
    if (!busqueda.trim()) return;
    setBuscando(true);
    try {
      const { Place } = await window.google.maps.importLibrary("places");
      const request = {
        textQuery: busqueda + ' Puerto Rico',
        fields: ["id", "displayName", "formattedAddress", "location"],
        maxResultCount: 8,
      };
      const { places } = await Place.searchByText(request);
      setBuscando(false);
      if (places && places.length > 0) {
        setLugares(places.map(p => ({
          id: p.id,
          name: p.displayName,
          address: p.formattedAddress || '',
          lat: p.location?.lat(),
          lng: p.location?.lng(),
        })));
      } else {
        setLugares([]);
      }
    } catch (e) {
      console.error(e);
      setBuscando(false);
      alert('Error buscando. Intenta de nuevo.');
    }
  };

  // Al escoger un lugar: verificar con GPS que el usuario está ahí
  // y que no lo calificó hace poco. Solo entonces sigue al rating.
  const seleccionarLugar = async (lugar) => {
    setErrorVerif('');
    if (!lugar.lat || !lugar.lng) {
      setErrorVerif('No tenemos la ubicación de este lugar. Prueba con otro resultado.');
      return;
    }
    setVerificando(lugar.id);
    try {
      // 1) ¿Dónde está el usuario ahora mismo?
      let pos;
      try {
        pos = await obtenerPosicion();
      } catch (e) {
        setErrorVerif(e?.code === 1
          ? 'Para encender un punto tienes que permitir la ubicación. Actívala en tu navegador y vuelve a intentar.'
          : 'No pudimos leer tu GPS. Sal a un sitio con mejor señal y vuelve a intentar.');
        return;
      }
      const { latitude, longitude, accuracy } = pos.coords;
      const dist = distanciaMetros(latitude, longitude, lugar.lat, lugar.lng);
      // Se perdona hasta 100 m de imprecisión del GPS dentro de edificios
      const margen = Math.min(accuracy || 0, 100);
      if (dist > RADIO_MAX_M + margen) {
        setErrorVerif(`Estás a ${formatoDistancia(dist)} de ${lugar.name}. Solo puedes encender un punto cuando estás en el lugar.`);
        return;
      }

      // 2) ¿Ya lo calificó en las últimas horas?
      const user = getAuth().currentUser;
      if (user) {
        const snap = await getDocs(query(
          collection(db, 'ratings'),
          where('userId', '==', user.uid),
          where('placeId', '==', lugar.id),
        ));
        const limite = Date.now() - HORAS_ENTRE_RATINGS * 3600000;
        const reciente = snap.docs
          .map(d => d.data().creadoEn?.toMillis() || 0)
          .find(t => t > limite);
        if (reciente) {
          const minsFaltan = Math.ceil((reciente + HORAS_ENTRE_RATINGS * 3600000 - Date.now()) / 60000);
          const espera = minsFaltan >= 60 ? `${Math.floor(minsFaltan / 60)} h ${minsFaltan % 60} min` : `${minsFaltan} min`;
          setErrorVerif(`Ya encendiste ${lugar.name} hace poco. Podrás calificarlo otra vez en ${espera}.`);
          return;
        }
      }

      // 3) Todo bien: seguimos
      setDistancia(dist);
      setPlaceName(lugar.name);
      setPlaceId(lugar.id);
      setPlaceLat(lugar.lat);
      setPlaceLng(lugar.lng);
      setPlaceZona(detectarZona(lugar.lat, lugar.lng));
      setStep('tipo');
    } catch (e) {
      console.error(e);
      setErrorVerif('Algo falló verificando tu ubicación. Intenta de nuevo.');
    } finally {
      setVerificando(null);
    }
  };

  const pick = (l) => setSel({ ...sel, [cat.key]: l });

  const goNext = () => {
    if (s === undefined) return;
    if (cur < CATS.length - 1) setCur(cur + 1);
    else guardar();
  };

  const goBack = () => { if (cur > 0) setCur(cur - 1); };

  const guardar = async () => {
    setSaving(true);
    try {
      const auth = getAuth();
      const user = auth.currentUser;
      const ahora = Timestamp.now();
      const expira = Timestamp.fromMillis(Date.now() + 6 * 60 * 60 * 1000);

      const vals = Object.values(sel).filter(v => v !== undefined);
      const promedio = vals.length > 0 ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
      const nivel = promedio >= 4.5 ? 'Encendío' : promedio >= 3.5 ? 'Prendío' : promedio >= 2.5 ? 'Tibio' : promedio >= 1.5 ? 'Flojo' : 'Apagao';

      await addDoc(collection(db, 'ratings'), {
        placeId,
        placeName,
        tipoLugar: tipo,
        zona: placeZona || 'Zona Metro',
        lat: placeLat,
        lng: placeLng,
        userId: user?.uid || 'anonimo',
        verificado: true,                          // pasó el check-in por GPS
        distanciaM: distancia != null ? Math.round(distancia) : null, // solo la distancia, nunca la posición del usuario
        ambiente: sel.ambiente || null,
        espacio: sel.espacio || null,
        musica: sel.musica || null,
        parking: sel.parking || null,
        precios: sel.precios || null,
        servicio: sel.servicio || null,
        promedio: Math.round(promedio * 10) / 10,
        nivel,
        creadoEn: ahora,
        expiraEn: expira,
      });

      setStep('done');
      if (onSubmitted) onSubmitted();
    } catch (e) {
      console.error(e);
      alert('Hubo un error. Intenta de nuevo.');
    } finally {
      setSaving(false);
    }
  };

  const card = {
    background: 'var(--surface)', border: '1px solid var(--border2)', borderRadius: '12px',
    width: '100%', maxWidth: '480px', overflow: 'hidden', position: 'relative',
  };

  const overlay = {
    position: 'fixed', inset: 0, zIndex: 200, background: 'rgba(0,0,0,0.85)',
    backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px',
  };

  if (step === 'done') {
    const vals = Object.values(sel).filter(v => v !== undefined);
    const prom = vals.reduce((a, b) => a + b, 0) / vals.length;
    const niv = prom >= 4.5 ? 'Encendío' : prom >= 3.5 ? 'Prendío' : prom >= 2.5 ? 'Tibio' : prom >= 1.5 ? 'Flojo' : 'Apagao';
    return (
      <div style={overlay} onClick={onClose}>
        <div style={{ ...card, padding: '48px 28px', textAlign: 'center' }} onClick={e => e.stopPropagation()}>
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>✦</div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '36px', color: 'var(--gold)', letterSpacing: '0.04em', marginBottom: '8px' }}>¡Encendío!</div>
          <div style={{ fontSize: '14px', color: 'var(--soft)', marginBottom: '4px' }}><strong style={{ color: 'var(--text)' }}>{placeName}</strong></div>
          <div style={{ fontSize: '12px', color: 'var(--muted)', marginBottom: '8px' }}>📍 {placeZona}</div>
          <div style={{ fontSize: '20px', fontWeight: 500, color: 'var(--gold)', marginBottom: '24px' }}>{niv}</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', justifyContent: 'center', marginBottom: '28px' }}>
            {Object.entries(sel).map(([k, v]) => (
              <div key={k} style={{ padding: '6px 14px', borderRadius: '20px', background: 'rgba(245,200,66,0.08)', border: '1px solid rgba(245,200,66,0.2)', fontSize: '12px', color: 'var(--gold)' }}>
                {CATS.find(c => c.key === k)?.name}: {NIVELES[v]}
              </div>
            ))}
          </div>
          <button className="s-btn" onClick={onClose}>Ver el mapa</button>
        </div>
      </div>
    );
  }

  if (step === 'location') {
    return (
      <div style={overlay} onClick={onClose}>
        <div style={card} onClick={e => e.stopPropagation()}>
          <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '24px', color: 'var(--gold)', letterSpacing: '0.04em' }}>Encender punto</div>
              <div style={{ fontSize: '12px', color: 'var(--soft)', marginTop: '2px' }}>Tienes que estar en el lugar · verificamos con tu GPS</div>
            </div>
            <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--soft)', fontSize: '22px', cursor: 'pointer' }}>×</button>
          </div>
          <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <button onClick={detectarUbicacion} disabled={buscando}
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', background: 'var(--gold)', color: '#0a0a0a', border: 'none', borderRadius: '8px', padding: '14px', fontSize: '14px', fontWeight: 500, cursor: 'pointer', fontFamily: 'var(--font-body)' }}>
              📍 {buscando ? 'Buscando...' : 'Detectar mi ubicación'}
            </button>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ flex: 1, height: '1px', background: 'var(--border)' }} />
              <span style={{ fontSize: '11px', color: 'var(--muted)' }}>o busca el lugar</span>
              <div style={{ flex: 1, height: '1px', background: 'var(--border)' }} />
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <input value={busqueda} onChange={e => setBusqueda(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && buscarManual()}
                placeholder="Nombre del lugar..." style={{ flex: 1, background: 'var(--surface2)', border: '1px solid var(--border2)', borderRadius: '4px', padding: '12px 16px', fontSize: '14px', color: 'var(--text)', fontFamily: 'var(--font-body)', outline: 'none' }} />
              <button onClick={buscarManual} style={{ background: 'var(--surface2)', border: '1px solid var(--border2)', borderRadius: '4px', padding: '12px 16px', color: 'var(--gold)', cursor: 'pointer', fontSize: '14px' }}>🔍</button>
            </div>
            {errorVerif && (
              <div role="alert" style={{ padding: '12px 14px', borderRadius: '8px', background: 'rgba(255,77,46,0.1)', border: '1px solid rgba(255,77,46,0.4)', color: '#ff9a85', fontSize: '13px', lineHeight: 1.45 }}>
                📍 {errorVerif}
              </div>
            )}
            {lugares.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '240px', overflowY: 'auto' }}>
                {lugares.map(l => (
                  <div key={l.id} onClick={() => !verificando && seleccionarLugar(l)}
                    style={{ padding: '12px 16px', background: 'var(--surface2)', border: '1px solid var(--border2)', borderRadius: '8px', cursor: 'pointer', transition: 'border-color 0.2s' }}
                    onMouseOver={e => e.currentTarget.style.borderColor = 'var(--gold)'}
                    onMouseOut={e => e.currentTarget.style.borderColor = 'var(--border2)'}>
                    <div style={{ fontSize: '14px', fontWeight: 500, color: 'var(--text)' }}>{l.name}</div>
                    <div style={{ fontSize: '12px', color: 'var(--soft)', marginTop: '2px' }}>{l.address}</div>
                    {verificando === l.id && (
                      <div style={{ fontSize: '12px', color: 'var(--gold)', marginTop: '6px' }}>Verificando que estás aquí...</div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (step === 'tipo') {
    return (
      <div style={overlay} onClick={onClose}>
        <div style={card} onClick={e => e.stopPropagation()}>
          <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '22px', color: 'var(--gold)', letterSpacing: '0.04em' }}>{placeName}</div>
              <div style={{ fontSize: '12px', color: 'var(--soft)', marginTop: '2px' }}>✓ Check-in verificado · {placeZona} · ¿Qué tipo de lugar es?</div>
            </div>
            <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--soft)', fontSize: '22px', cursor: 'pointer' }}>×</button>
          </div>
          <div style={{ padding: '24px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            {TIPOS.map(t => (
              <button key={t.key} onClick={() => { setTipo(t.key); setStep('rating'); }}
                style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '14px 16px', background: tipo === t.key ? 'rgba(245,200,66,0.1)' : 'var(--surface2)', border: tipo === t.key ? '1px solid var(--gold)' : '1px solid var(--border2)', borderRadius: '8px', cursor: 'pointer', fontFamily: 'var(--font-body)', color: 'var(--text)', fontSize: '14px', transition: 'all 0.15s', textAlign: 'left' }}>
                <span style={{ fontSize: '20px' }}>{t.emoji}</span>
                <span>{t.label}</span>
              </button>
            ))}
          </div>
          <div style={{ padding: '0 24px 20px' }}>
            <button onClick={() => setStep('location')} style={{ background: 'none', border: 'none', color: 'var(--soft)', fontSize: '13px', cursor: 'pointer', fontFamily: 'var(--font-body)' }}>← Cambiar lugar</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={overlay} onClick={onClose}>
      <div style={card} onClick={e => e.stopPropagation()}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: '15px', fontWeight: 500, color: 'var(--text)' }}>{placeName}</div>
            <div style={{ fontSize: '11px', color: 'var(--soft)', marginTop: '2px' }}>{TIPOS.find(t => t.key === tipo)?.emoji} {TIPOS.find(t => t.key === tipo)?.label} · {placeZona}</div>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--soft)', fontSize: '22px', cursor: 'pointer' }}>×</button>
        </div>

        <div style={{ padding: '12px 20px 0' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
            <span style={{ fontSize: '11px', letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--gold)' }}>{cat.name}</span>
            <span style={{ fontSize: '11px', color: 'var(--muted)' }}>{cur + 1} de {CATS.length}</span>
          </div>
          <div style={{ height: '3px', background: 'var(--border)', borderRadius: '2px', overflow: 'hidden' }}>
            <div style={{ height: '100%', background: 'var(--gold)', borderRadius: '2px', width: `${((cur + 1) / CATS.length) * 100}%`, transition: 'width 0.4s' }} />
          </div>
          <div style={{ display: 'flex', gap: '6px', marginTop: '10px', justifyContent: 'center' }}>
            {CATS.map((_, i) => (
              <div key={i} style={{ width: i === cur ? '18px' : '6px', height: '6px', borderRadius: i === cur ? '3px' : '50%', background: i < cur ? 'var(--gold)' : i === cur ? 'var(--gold)' : 'var(--border)', transition: 'all 0.3s' }} />
            ))}
          </div>
        </div>

        <div style={{ padding: '20px 20px 12px' }}>
          <div style={{ fontSize: '28px', marginBottom: '10px' }}>{cat.emoji}</div>
          <div style={{ fontSize: '18px', fontWeight: 500, color: 'var(--text)', marginBottom: '4px' }}>{cat.q}</div>
          <div style={{ fontSize: '12px', color: 'var(--soft)', marginBottom: '16px' }}>{cat.hint}</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
            {cat.opts.map(o => (
              <div key={o.l} onClick={() => pick(o.l)}
                style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 14px', background: s === o.l ? 'rgba(245,200,66,0.07)' : '#1a1a1a', border: s === o.l ? '1px solid var(--gold)' : '1px solid #2a2a2a', borderRadius: '10px', cursor: 'pointer', transition: 'all 0.15s' }}>
                <div style={{ width: '28px', height: '28px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', fontWeight: 600, flexShrink: 0, background: o.l === 5 ? 'rgba(245,200,66,.15)' : o.l === 4 ? 'rgba(255,140,66,.15)' : o.l === 3 ? 'rgba(100,160,255,.12)' : o.l === 2 ? 'rgba(100,120,200,.12)' : 'rgba(80,80,80,.25)', color: o.l === 5 ? 'var(--gold)' : o.l === 4 ? '#ff8c42' : o.l === 3 ? '#64a0ff' : o.l === 2 ? '#6478c8' : 'var(--soft)' }}>
                  {o.l}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: '13px', fontWeight: 500, marginBottom: '2px', color: o.l === 5 ? 'var(--gold)' : o.l === 4 ? '#ff8c42' : o.l === 3 ? '#64a0ff' : o.l === 2 ? '#6478c8' : 'var(--soft)' }}>{o.n}</div>
                  <div style={{ fontSize: '11px', color: 'var(--soft)', lineHeight: 1.4 }}>{o.d}</div>
                </div>
                <div style={{ fontSize: '14px', color: 'var(--gold)', opacity: s === o.l ? 1 : 0, transition: 'opacity 0.15s' }}>✓</div>
              </div>
            ))}
          </div>
        </div>

        <div style={{ padding: '14px 20px 20px', display: 'flex', gap: '10px', borderTop: '1px solid var(--border)', background: '#111' }}>
          <button onClick={goBack} style={{ flex: 1, padding: '13px', borderRadius: '8px', background: '#1e1e1e', border: '1.5px solid #444', color: '#ccc', fontSize: '14px', fontWeight: 500, cursor: 'pointer', fontFamily: 'var(--font-body)', visibility: cur === 0 ? 'hidden' : 'visible' }}>← Atrás</button>
          <button onClick={goNext} disabled={saving || s === undefined}
            style={{ flex: 2, padding: '13px', borderRadius: '8px', background: s !== undefined ? 'var(--gold)' : '#252525', border: s !== undefined ? '1px solid var(--gold)' : '1.5px solid #444', color: s !== undefined ? '#0a0a0a' : '#666', fontSize: '14px', fontWeight: 500, cursor: s !== undefined ? 'pointer' : 'default', fontFamily: 'var(--font-body)', transition: 'all 0.2s' }}>
            {saving ? 'Guardando...' : cur === CATS.length - 1 ? 'Someter ✓' : 'Siguiente →'}
          </button>
        </div>
      </div>
    </div>
  );
}
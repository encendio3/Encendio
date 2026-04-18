import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { db } from '../config/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

const cats = [
  {key:'ambiente',name:'Ambiente',emoji:'🔥',q:'¿Cómo está el ambiente?',hint:'La energía general del lugar',opts:[{l:5,n:'Encendío',d:'Esto está que arde, to el mundo está en su salsa'},{l:4,n:'Prendío',d:'Está bueno el ambiente, la gente está activa'},{l:3,n:'Tibio',d:'Está so so, ni fu ni fa'},{l:2,n:'Flojo',d:'Está medio muerto, la gente en su burbuja'},{l:1,n:'Apagao',d:'Esto está muerto, ni un alma con energía'}]},
  {key:'espacio',name:'Espacio',emoji:'👥',q:'¿Qué tan lleno está?',hint:'Capacidad y comodidad del lugar',opts:[{l:5,n:'Encendío',d:'Esto está a tope, no cabe ni un alma más'},{l:4,n:'Prendío',d:'Lleno pero todavía te mueves sin drama'},{l:3,n:'Tibio',d:'Ni lleno ni vacío, normal normal'},{l:2,n:'Flojo',d:'Hay espacio pa bailar solo, poca gente'},{l:1,n:'Apagao',d:'Somos cuatro gatos y el bartender'}]},
  {key:'musica',name:'Música',emoji:'🎵',q:'¿Cómo está la música?',hint:'Lo que está sonando esta noche',opts:[{l:5,n:'Encendío',d:'La música está en su punto, to el mundo en la pista'},{l:4,n:'Prendío',d:'Está sonando bien sabroso, el cuerpo se mueve solo'},{l:3,n:'Tibio',d:'Está pasable, no ofende pero tampoco convence'},{l:2,n:'Flojo',d:'Mezcla bien chipichape, no convence a nadie'},{l:1,n:'Apagao',d:'Esto está en silencio o sonando un desastre'}]},
  {key:'parking',name:'Parking',emoji:'🚗',q:'¿Cómo estuvo el parking?',hint:'Facilidad para estacionar',opts:[{l:5,n:'Encendío',d:'Parquié cerquita, rápido y gratis'},{l:4,n:'Prendío',d:'Encontré sin dar muchas vueltas'},{l:3,n:'Tibio',d:'Tuve que caminar un chin pero encontré'},{l:2,n:'Flojo',d:'Me tardé un siglo buscando, casi me voy'},{l:1,n:'Apagao',d:'Llegué en Uber porque esto es un tapón'}]},
  {key:'precios',name:'Precios',emoji:'💵',q:'¿Cómo están los precios?',hint:'Valor por lo que pagas',opts:[{l:5,n:'Encendío',d:'Está bien de precio, vale cada chavito'},{l:4,n:'Prendío',d:'Normal, dentro de lo que uno espera'},{l:3,n:'Tibio',d:'Un poquito caros pero se perdona'},{l:2,n:'Flojo',d:'Los precios están pasaos, caro pa lo que es'},{l:1,n:'Apagao',d:'Esto es un robo, paqueteros totales'}]},
  {key:'servicio',name:'Servicio en el bar',emoji:'🍹',q:'¿Cómo está el servicio?',hint:'Qué tan fácil es pedir una bebida',opts:[{l:5,n:'Encendío',d:'Te atienden al momento, el trago llega volando'},{l:4,n:'Prendío',d:'Espera corta, sin changuería'},{l:3,n:'Tibio',d:'Hay que esperar un chin pero llega'},{l:2,n:'Flojo',d:'Los del bar arrollaos, tardas un chin pa que te atiendan'},{l:1,n:'Apagao',d:'Imposible pedir, te quedas con la sed y el bembe parao'}]}
];

export default function Rating({ placeId, placeName, onClose }) {
  const navigate = useNavigate();
  const [started, setStarted] = useState(false);
  const [cur, setCur] = useState(0);
  const [sel, setSel] = useState({});
  const [finished, setFinished] = useState(false);
  const [saving, setSaving] = useState(false);

  const cat = cats[cur];
  const s = sel[cat?.key];

  const pick = (l) => setSel({ ...sel, [cat.key]: l });
  const goNext = () => {
    if (s === undefined) return;
    if (cur < cats.length - 1) setCur(cur + 1);
    else guardarRating();
  };
  const goBack = () => { if (cur > 0) setCur(cur - 1); };

  const guardarRating = async () => {
    setSaving(true);
    try {
      const auth = getAuth();
      const user = auth.currentUser;
      await addDoc(collection(db, 'ratings'), {
        placeId: placeId || 'sin-id',
        placeName: placeName || 'Lugar desconocido',
        userId: user?.uid || 'anonimo',
        ambiente: sel.ambiente || null,
        espacio: sel.espacio || null,
        musica: sel.musica || null,
        parking: sel.parking || null,
        precios: sel.precios || null,
        servicio: sel.servicio || null,
        creadoEn: serverTimestamp()
      });
      setFinished(true);
    } catch (e) {
      console.error('Error guardando rating:', e);
      alert('Hubo un error. Intenta de nuevo.');
    } finally {
      setSaving(false);
    }
  };

  const reset = () => {
    setCur(0); setSel({}); setFinished(false); setStarted(false);
    if (onClose) onClose();
  };

  if (finished) {
    const nm = {5:'Encendío',4:'Prendío',3:'Tibio',2:'Flojo',1:'Apagao'};
    const cn = {ambiente:'Ambiente',espacio:'Espacio',musica:'Música',parking:'Parking',precios:'Precios',servicio:'Servicio'};
    return (
      <div className="phone">
        <div className="success show">
          <div className="s-icon">✦</div>
          <div className="s-title">¡Encendío!</div>
          <div className="s-sub">Tu rating fue añadido al mapa. Gracias por mantener la comunidad al día.</div>
          <div className="s-pills">
            {Object.entries(sel).map(([k, v]) => (
              <div key={k} className="s-pill">{cn[k]}: {nm[v]}</div>
            ))}
          </div>
          <button className="s-btn" onClick={reset}>Ver el mapa</button>
        </div>
      </div>
    );
  }

  return (
    <div className="phone">
      {!started ? (
        <div className="notify-banner" style={{ display: 'flex' }}>
          <div className="notify-dot"></div>
          <div className="notify-text">
            <strong>¿Estás en {placeName || 'este lugar'}?</strong>
            ¿Cómo está el ambiente esta noche?
          </div>
          <button className="notify-btn-sm" onClick={() => setStarted(true)}>Calificar</button>
        </div>
      ) : (
        <div className="flow" style={{ display: 'block' }}>
          <div className="topbar">
            <div>
              <div className="place-name">{placeName || 'Calificando'}</div>
              <div className="place-sub">Calificando ahora</div>
            </div>
            <button className="close-btn" onClick={reset}>×</button>
          </div>

          <div className="prog-wrap">
            <div className="prog-label">
              <div className="prog-cat">{cat.name}</div>
              <div className="prog-n">{cur + 1} de {cats.length}</div>
            </div>
            <div className="prog-bar">
              <div className="prog-fill" style={{ width: `${((cur + 1) / cats.length) * 100}%` }}></div>
            </div>
            <div className="prog-dots">
              {cats.map((_, i) => (
                <div key={i} className={`dot ${i < cur ? 'done' : ''} ${i === cur ? 'active' : ''}`}></div>
              ))}
            </div>
          </div>

          <div className="card">
            <div className="cat-emoji">{cat.emoji}</div>
            <div className="cat-q">{cat.q}</div>
            <div className="cat-hint">{cat.hint}</div>
            <div className="opts">
              {cat.opts.map(o => (
                <div key={o.l} className={`opt ${s === o.l ? 'sel' : ''}`} onClick={() => pick(o.l)}>
                  <div className={`opt-lvl l${o.l}`}>{o.l}</div>
                  <div className="opt-info">
                    <div className={`opt-name n${o.l}`}>{o.n}</div>
                    <div className="opt-desc">{o.d}</div>
                  </div>
                  <div className="opt-chk">✓</div>
                </div>
              ))}
            </div>
          </div>

          <div className="btns">
            <button className="btn-back" style={{ visibility: cur === 0 ? 'hidden' : 'visible' }} onClick={goBack}>← Atrás</button>
            <button className={`btn-next ${s !== undefined ? 'ready' : ''}`} onClick={goNext} disabled={saving}>
              {saving ? 'Guardando...' : cur === cats.length - 1 ? 'Someter ✓' : 'Siguiente →'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { doc, updateDoc } from 'firebase/firestore';
import { auth, db } from '../config/firebase';

const municipios = ["Adjuntas","Aguada","Aguadilla","Aguas Buenas","Aibonito","Añasco","Arecibo","Arroyo","Barceloneta","Barranquitas","Bayamón","Cabo Rojo","Caguas","Camuy","Canóvanas","Carolina","Cataño","Cayey","Ceiba","Ciales","Cidra","Coamo","Comerío","Corozal","Culebra","Dorado","Fajardo","Florida","Guánica","Guayama","Guayanilla","Guaynabo","Gurabo","Hatillo","Hormigueros","Humacao","Isabela","Jayuya","Juana Díaz","Juncos","Lajas","Lares","Las Marías","Las Piedras","Loíza","Luquillo","Manatí","Maricao","Maunabo","Mayagüez","Moca","Morovis","Naguabo","Naranjito","Orocovis","Patillas","Peñuelas","Ponce","Quebradillas","Rincón","Río Grande","Sabana Grande","Salinas","San Germán","San Juan","San Lorenzo","San Sebastián","Santa Isabel","Toa Alta","Toa Baja","Trujillo Alto","Utuado","Vega Alta","Vega Baja","Vieques","Villalba","Yabucoa","Yauco"];

const steps = [
  {key:'genero',emoji:'👤',q:'¿Cómo te identificas?',hint:'Selecciona una opción',type:'single',opts:['Masculino','Femenino','No binario','Prefiero no decir']},
  {key:'edad',emoji:'🎂',q:'¿En qué rango de edad estás?',hint:'Selecciona tu rango',type:'single',opts:['18-24','25-30','31-37','38-45','45-55','55+']},
  {key:'pueblo',emoji:'📍',q:'¿De qué pueblo eres?',hint:'Tu municipio en Puerto Rico',type:'select',opts:municipios},
  {key:'musica',emoji:'🎵',q:'¿Qué música te mueve?',hint:'Puedes elegir varias',type:'multi',opts:['Reggaetón','Salsa','Merengue','Bachata','Electrónica','Hip Hop','Rock','Pop','Otros']},
  {key:'baila',emoji:'💃',q:'¿Bailas?',hint:'Sé honesto/a',type:'single',opts:['Sí, soy de la pista','A veces, si la música pega','No, soy más de observar']},
  {key:'frecuencia',emoji:'📅',q:'¿Con qué frecuencia sales?',hint:'En promedio',type:'single',opts:['Todos los fines de semana','2-3 veces al mes','Una vez al mes','Rara vez']},
  {key:'cuando',emoji:'🌙',q:'¿Cuándo jangueas?',hint:'¿Entre semana, weekend o cualquier día?',type:'single',opts:['Entre semana','Fines de semana','Cualquier día, yo soy de janguear']},
  {key:'grupo',emoji:'👫',q:'¿Prefieres ir?',hint:'Tu estilo social',type:'single',opts:['En grupo','Solo/a','Me da igual']},
  {key:'experiencias',emoji:'✨',q:'¿Qué experiencias buscas?',hint:'Puedes elegir varias',type:'multi',opts:['Chinchorreo','Música en vivo','Parties / Club','Eventos culturales','De todo un poco']},
];

export default function Onboarding() {
  const navigate = useNavigate();
  const [cur, setCur] = useState(0);
  const [sel, setSel] = useState({});
  const [finished, setFinished] = useState(false);
  const [saving, setSaving] = useState(false); // Para mostrar que está guardando

  const s = steps[cur];
  const val = sel[s.key];

  const pickSingle = (v) => setSel({ ...sel, [s.key]: v });
  
  const pickMulti = (v) => {
    const arr = sel[s.key] || [];
    if (arr.includes(v)) {
      setSel({ ...sel, [s.key]: arr.filter(item => item !== v) });
    } else {
      setSel({ ...sel, [s.key]: [...arr, v] });
    }
  };

  const pickSelect = (v) => setSel({ ...sel, [s.key]: v || undefined });

  const hasVal = s.type === 'multi' ? (val && val.length > 0) : !!val;

  // === AQUÍ ESTÁ LA MAGIA QUE GUARDA EN FIREBASE ===
  const goNext = async () => {
    if (!hasVal) return;
    
    // Si no es la última pregunta, pasa a la siguiente
    if (cur < steps.length - 1) {
      setCur(cur + 1);
    } 
    // Si es la última pregunta, guarda todo en Firebase
    else {
      setSaving(true);
      try {
        const user = auth.currentUser;
        if (user) {
          // Buscamos el documento de este usuario en específico
          const userRef = doc(db, 'usuarios', user.uid);
          // Actualizamos su documento añadiendo todas las respuestas del onboarding
          await updateDoc(userRef, {
            perfilOnboarding: sel,
            perfilCompleto: true
          });
        }
        setFinished(true); // Mostramos la pantalla de éxito
      } catch (error) {
        console.error("Error guardando datos:", error);
        alert("Hubo un error guardando tu perfil. Intenta de nuevo.");
      } finally {
        setSaving(false);
      }
    }
  };

  const goBack = () => { if (cur > 0) setCur(cur - 1); };

  if (finished) {
    return (
      <div className="wrap" style={{ marginTop: '50px' }}>
        <div className="success show">
          <div className="s-icon">✦</div>
          <div className="s-title">¡Prendío!</div>
          <div className="s-sub">Tu perfil está listo. Ahora el mapa sabe quién eres y qué buscas.</div>
          <button className="s-btn" onClick={() => navigate('/')}>Ver el mapa</button>
        </div>
      </div>
    );
  }

  return (
    <div className="wrap" style={{ marginTop: '50px' }}>
      <div id="main">
        <div className="header">
          <div className="logo">ENCENDI'O</div>
          <div className="prog-bar">
            <div className="prog-fill" style={{ width: `${((cur + 1) / steps.length) * 100}%` }}></div>
          </div>
          <div className="prog-label">
            <div className="prog-step">{s.q.length > 30 ? s.q.substring(0, 28) + '…' : s.q}</div>
            <div className="prog-count">{cur + 1} de {steps.length}</div>
          </div>
        </div>
        
        <div className="card">
          <div className="step-emoji">{s.emoji}</div>
          <div className="step-q">{s.q}</div>
          <div className="step-hint">{s.hint}</div>
          
          {s.type === 'single' && (
            <div className="single-opts">
              {s.opts.map(o => (
                <div key={o} className={`s-opt ${val === o ? 'sel' : ''}`} onClick={() => pickSingle(o)}>
                  <span>{o}</span><span className="chk">✓</span>
                </div>
              ))}
            </div>
          )}

          {s.type === 'multi' && (
            <div className="multi-opts">
              {s.opts.map(o => {
                const isSel = (val || []).includes(o);
                return (
                  <div key={o} className={`m-opt ${isSel ? 'sel' : ''}`} onClick={() => pickMulti(o)}>
                    {o}
                  </div>
                )
              })}
            </div>
          )}

          {s.type === 'select' && (
            <div className="sel-wrap">
              <select value={val || ''} onChange={(e) => pickSelect(e.target.value)}>
                <option value="">Selecciona tu municipio</option>
                {s.opts.map(o => (
                  <option key={o} value={o}>{o}</option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="footer">
          <button className="btn-back" style={{ visibility: cur === 0 ? 'hidden' : 'visible' }} onClick={goBack}>← Atrás</button>
          
          <button 
            className={`btn-next ${hasVal ? 'ready' : ''}`} 
            onClick={goNext}
            disabled={saving}
          >
            {saving ? 'Guardando...' : (cur === steps.length - 1 ? 'Completar perfil ✓' : 'Siguiente →')}
          </button>
        </div>
      </div>
    </div>
  );
}
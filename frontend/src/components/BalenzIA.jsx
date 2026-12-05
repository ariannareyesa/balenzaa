import React, { useState, useRef, useEffect } from 'react';

const MAX_MENSAJES_SESION = 3;
const MAX_CARACTERES = 500;

const SUGERENCIAS_RAPIDAS = [
  '¿Cómo hago un encargo?',
  '¿Cómo pago mi pedido?'
];

function BalenzIA() {
  const [abierto, setAbierto] = useState(false);
  const [mensajes, setMensajes] = useState([
    { remitente: 'bot', texto: '¡Hola! 🌸 Soy balenzIA, tu asistente virtual de crochet. ¿En qué te puedo ayudar hoy?' }
  ]);
  const [inputTexto, setInputTexto] = useState('');
  const [cargando, setCargando] = useState(false);
  const [mensajesEnviados, setMensajesEnviados] = useState(0);
  const listaMensajesRef = useRef(null);

  const limiteAlcanzado = mensajesEnviados >= MAX_MENSAJES_SESION;

  useEffect(() => {
    if (listaMensajesRef.current) {
      listaMensajesRef.current.scrollTop = listaMensajesRef.current.scrollHeight;
    }
  }, [mensajes, cargando, abierto]);

  const enviarConsulta = async (textoDirecto) => {
    const mensajeUsuario = (typeof textoDirecto === 'string' ? textoDirecto : inputTexto).trim();
    if (!mensajeUsuario || cargando || limiteAlcanzado) return;

    const historialPrevio = mensajes
      .filter(m => m.texto && m.texto.trim())
      .slice(-8);

    setMensajesEnviados(prev => prev + 1);
    setMensajes(prev => [
      ...prev,
      { remitente: 'usuario', texto: mensajeUsuario },
      { remitente: 'bot', texto: '' }
    ]);
    if (typeof textoDirecto !== 'string') {
      setInputTexto('');
    }
    setCargando(true);

    const actualizarUltimoBot = (nuevoTexto) => {
      setMensajes(prev => {
        const copia = [...prev];
        const ultimoIdx = copia.length - 1;
        if (ultimoIdx >= 0 && copia[ultimoIdx].remitente === 'bot') {
          copia[ultimoIdx] = { ...copia[ultimoIdx], texto: nuevoTexto };
        }
        return copia;
      });
    };

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mensaje: mensajeUsuario,
          historial: historialPrevio
        })
      });

      const contentType = res.headers.get('content-type') || '';

      if (res.status === 429) {
        let dataError = null;
        try {
          dataError = await res.json();
        } catch (_) {}
        actualizarUltimoBot(
          dataError?.respuesta || 'Alcanzaste el límite de mensajes por ahora. Escríbele a Romina directo por WhatsApp.'
        );
        return;
      }

      if (contentType.includes('application/json')) {
        const data = await res.json();
        actualizarUltimoBot(data.respuesta || data.error || 'Te responderemos pronto por WhatsApp.');
        return;
      }

      if (!res.ok) {
        actualizarUltimoBot('El servidor está despertando 🌸 Intenta enviar tu mensaje de nuevo en unos segundos o escríbele a Romina por WhatsApp.');
        return;
      }

      if (!res.body) {
        const textoPlano = await res.text();
        actualizarUltimoBot(textoPlano.trim() || 'Te responderemos pronto por WhatsApp.');
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let acumulado = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        acumulado += decoder.decode(value, { stream: true });
        actualizarUltimoBot(acumulado);
      }

      if (!acumulado.trim()) {
        actualizarUltimoBot('Te responderemos pronto por WhatsApp.');
      }
    } catch (err) {
      console.error(err);
      actualizarUltimoBot('Ocurrió un pequeño error de conexión, pero Romina te atiende con gusto en el botón de WhatsApp.');
    } finally {
      setCargando(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    enviarConsulta();
  };

  return (
    <div style={{ position: 'fixed', bottom: '20px', left: '20px', zIndex: 9998, fontFamily: 'var(--f-cuerpo)' }}>
      {!abierto && (
        <button
          type="button"
          onClick={() => setAbierto(true)}
          aria-label="Abrir asistente balenzIA"
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            padding: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            filter: 'drop-shadow(0 4px 12px rgba(116,64,79,0.2))',
            transition: 'transform 0.2s ease'
          }}
          onMouseOver={(e) => e.currentTarget.style.transform = 'scale(1.06)'}
          onMouseOut={(e) => e.currentTarget.style.transform = 'scale(1)'}
        >
          <img
            src="/images/balenzIA.png"
            alt="balenzIA"
            style={{ width: '90px', height: 'auto', objectFit: 'contain', display: 'block' }}
          />
        </button>
      )}

      {abierto && (
        <div style={{
          width: '330px',
          height: '445px',
          background: 'white',
          borderRadius: '24px',
          boxShadow: '0 12px 35px rgba(116,64,79,0.22)',
          border: '2px solid var(--rosa-claro)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden'
        }}>
          <div style={{
            background: 'var(--rosa)',
            color: 'white',
            padding: '0.7rem 1rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontWeight: 'bold'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <img
                src="/images/balenzIA.png"
                alt="balenzIA"
                style={{ width: '35px', height: 'auto', objectFit: 'contain' }}
              />
              <span style={{ fontFamily: 'var(--f-titulo)', fontSize: '1.1rem' }}>balenzIA</span>
            </div>
            <button
              type="button"
              onClick={() => setAbierto(false)}
              style={{ background: 'none', border: 'none', color: 'white', fontSize: '1.2rem', cursor: 'pointer' }}
            >
              ✕
            </button>
          </div>

          <div
            ref={listaMensajesRef}
            style={{ flex: 1, padding: '1rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.6rem', background: '#FFFDF9' }}
          >
            {mensajes.map((m, index) => {
              if (m.remitente === 'bot' && !m.texto && cargando) return null;
              return (
                <div key={index} style={{
                  alignSelf: m.remitente === 'usuario' ? 'flex-end' : 'flex-start',
                  background: m.remitente === 'usuario' ? 'var(--rosa-pastel)' : 'white',
                  color: 'var(--tinta)',
                  padding: '0.6rem 0.9rem',
                  borderRadius: '16px',
                  fontSize: '0.88rem',
                  maxWidth: '80%',
                  border: m.remitente === 'bot' ? '1px solid var(--rosa-claro)' : 'none',
                  whiteSpace: 'pre-line'
                }}>
                  {m.texto}
                </div>
              );
            })}
            {cargando && <div style={{ fontSize: '0.8rem', color: '#888', fontStyle: 'italic' }}>balenzIA está escribiendo...</div>}
          </div>

          {!limiteAlcanzado && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', padding: '0.45rem 0.65rem', background: '#FFFDF9', borderTop: '1px solid rgba(243,166,184,0.35)' }}>
              {SUGERENCIAS_RAPIDAS.map((sugerencia) => (
                <button
                  key={sugerencia}
                  type="button"
                  disabled={cargando}
                  onClick={() => enviarConsulta(sugerencia)}
                  style={{
                    fontSize: '0.73rem',
                    padding: '4px 9px',
                    borderRadius: '999px',
                    border: '1px solid var(--rosa-claro)',
                    background: 'white',
                    color: 'var(--tinta)',
                    cursor: cargando ? 'not-allowed' : 'pointer',
                    opacity: cargando ? 0.6 : 1
                  }}
                >
                  {sugerencia}
                </button>
              ))}
            </div>
          )}

          <div style={{ fontSize: '0.72rem', color: '#888', padding: '0.25rem 0.7rem', background: 'white' }}>
            {limiteAlcanzado
              ? 'Alcanzaste el límite de esta sesión. Usa Encargos o WhatsApp.'
              : `Mensajes restantes: ${MAX_MENSAJES_SESION - mensajesEnviados}/${MAX_MENSAJES_SESION}`}
          </div>

          <form onSubmit={handleSubmit} style={{ display: 'flex', borderTop: '1px solid var(--rosa-claro)', padding: '0.5rem', background: 'white' }}>
            <input
              type="text"
              value={inputTexto}
              maxLength={MAX_CARACTERES}
              onChange={e => setInputTexto(e.target.value)}
              placeholder={limiteAlcanzado ? 'Límite alcanzado' : 'Escribe tu duda...'}
              disabled={cargando || limiteAlcanzado}
              style={{ flex: 1, border: 'none', padding: '0.5rem', fontSize: '0.9rem', outline: 'none' }}
            />
            <button
              type="submit"
              disabled={cargando || limiteAlcanzado}
              style={{
                background: 'var(--rosa)',
                color: 'white',
                border: 'none',
                borderRadius: '12px',
                padding: '0 0.9rem',
                cursor: (cargando || limiteAlcanzado) ? 'not-allowed' : 'pointer',
                fontWeight: 'bold',
                opacity: (cargando || limiteAlcanzado) ? 0.65 : 1
              }}
            >
              ➤
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

export default BalenzIA;
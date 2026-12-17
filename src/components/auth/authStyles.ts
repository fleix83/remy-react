import type React from 'react'

/** Field / button styles shared by the stand-alone auth pages (match the landing login). */
export const authStyles = {
  field: { width: '75vw', maxWidth: 340 } as React.CSSProperties,
  label: {
    display: 'block', fontSize: 13, fontWeight: 500, marginBottom: 4, color: '#144220', textAlign: 'left',
  } as React.CSSProperties,
  input: { width: '100%', fontSize: 16, border: '1.5px solid #5482ff' } as React.CSSProperties,
  inputClass: 'px-4 py-3 rounded-xl focus:outline-none focus:ring-2 bg-white',
  submit: {
    width: '75vw', maxWidth: 340, padding: '14px 28px', backgroundColor: '#5482ff', color: '#fff',
    fontFamily: "'Nunito Sans', sans-serif", fontSize: 20, fontWeight: 600, borderRadius: 25,
    border: 'none', cursor: 'pointer', marginTop: 8,
  } as React.CSSProperties,
}

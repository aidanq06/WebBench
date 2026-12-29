import type { ReactNode } from 'react'
import type { ArtProps } from './types'

const paper = 'var(--paper)'
const ink = 'currentColor'

export function Bauhaus({ group }: ArtProps) {
  return (
    <g fill={ink} stroke="none">
      {group === 'Reasoning' && <>
        <path d="M31 16 75 36l44-20v44a44 44 0 0 1-88 0Z" opacity=".24" />
        <path d="M31 16 75 36v68a44 44 0 0 1-44-44Z" />
        <circle cx="53" cy="52" r="21" fill={paper} />
        <circle cx="97" cy="52" r="21" fill={paper} />
        <g className="art-lift">
          <circle cx="58" cy="53" r="10" />
          <circle cx="92" cy="53" r="10" />
        </g>
        <path d="M65 72h20L75 85Z" fill={paper} />
        <path d="M75 72h10L75 85Z" />
      </>}
      {group === 'Language' && <>
        {[30, 77].map((x, i) => (
          <g key={x} transform={`translate(${x} 21)`}>
            <path d="M0 42V0a42 42 0 0 1 42 42Z" opacity={i ? 1 : .3} />
            <path d="M42 42A42 42 0 0 1 0 84V64a22 22 0 0 0 22-22Z" opacity={i ? .3 : 1} />
            <path d="M0 42V0h42v42Z" opacity=".12" />
          </g>
        ))}
      </>}
      {group === 'Quantitative' && <>
        <path d="M71 20a42 42 0 0 0 0 84Z" />
        <path d="M75 104V63h41a41 41 0 0 1-41 41" opacity=".26" />
        <g className="art-lift">
          <path d="M79 55V13a42 42 0 0 1 42 42Z" opacity=".55" />
          <path d="M79 55V13a42 42 0 0 1 29.7 12.3Z" />
        </g>
        <circle cx="71" cy="62" r="14" fill={paper} />
      </>}
      {group === 'Practical' && <>
        <path d="M53 39a22 22 0 0 1 44 0H86a11 11 0 0 0-22 0Z" />
        <path d="M26 39h98v62H26Z" opacity=".25" />
        <path d="M26 39h98a49 32 0 0 1-98 0Z" />
        <path d="M26 39a49 32 0 0 0 49 32v30H26Z" opacity=".42" />
        <circle cx="75" cy="71" r="12" fill={paper} />
        <circle cx="75" cy="71" r="6" />
      </>}
    </g>
  )
}

// The pixel drawings share a 32 × 32 grid and a two-pixel halftone.
export function Pixel({ group, id }: ArtProps) {
  const shade = `url(#${id})`
  return (
    <g fill={ink} stroke="none" transform="translate(27 12) scale(3)" shapeRendering="crispEdges">
      <defs>
        <pattern id={id} width="2" height="2" patternUnits="userSpaceOnUse">
          <path fill={ink} d="M0 0h1v1H0zM1 1h1v1H1z" />
        </pattern>
      </defs>
      {group === 'Reasoning' && <>
        <path d="M5 0h20v1h2v2h1v23h-1v4h-1v1H5v-1H4v-4H3V2h1V1h1Z" />
        <path fill={paper} d="M5 1h20v1h1v23H4V2h1ZM5 26h20v3H5Z" />
        <path fill={shade} d="M24 2h2v23H4v-2h19V4h1ZM5 27h20v2H5Z" />
        <path d="M7 3h16v1h1v12h-1v1H7v-1H6V4h1ZM7 20h2v2H7Zm6 0h10v1H13Z" />
        <path fill={paper} d="M9 7h2v1h1v1h1v2h-1v1h-1v1H9v-2h1V9H9Zm5 5h4v1h-4Z" />
        <g className="art-lift">
          <path fill={paper} d="M19 11h2v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1h-4v1h1v2h1v2h-3v-1h-1v-2h-1v-1h-1v1h-1v1h-1Z" />
          <path d="M20 12h1v1h1v1h1v1h1v1h1v1h1v1h1v1h-3v2h1v2h1v1h-2v-2h-1v-2h-1v-1h-1v2h-1Z" />
        </g>
      </>}
      {group === 'Language' && <>
        <path d="M3 0h16v1h1v1h1v1h1v1h1v1h1v1h1v2h1v23H4v-2H3Z" />
        <path fill={paper} d="M4 1h14v6h6v21H4ZM19 2h1v1h1v1h1v1h1v1h-4Z" />
        <path fill={shade} d="M4 26h20v2H4ZM22 8h2v18h-2Z" />
        <path d="M7 15h1v-3h1V9h1V6h1V4h3v2h1v3h1v3h1v3h1v1h-5v-1h1v-2h-4v2h1v1H7Z" />
        <path fill={paper} d="M12 7h1v2h1v2h-3V9h1Z" />
        <path d="M7 18h10v1H7Zm0 3h7v1H7Zm0 3h5v1H7Z" />
        <g className="art-lift">
          <path fill={paper} d="M25 9h1v8h-1v1h-1v1h-1v1h-2v-7h1v-1h1v-1h1v-1h1Z" />
          <path d="M26 9h2v1h1v1h1v1h-6v-1h1v-1h1ZM15 21h6v1h-1v1h-1v1h-2v1h-3v-2h1Z" />
          {Array.from({ length: 9 }, (_, i) => (
            <g key={i} transform={`translate(${15 + i} ${20 - i})`}>
              <path d="M0 0h7v1H0Z" />
              <path fill={paper} d="M1 0h2v1H1Z" />
            </g>
          ))}
          <path fill={paper} d="M16 21h2v1h-2Zm0 1h3v1h-3Zm9-12h1v1h-1Zm1 1h1v1h-1Zm1 1h1v1h-1Zm1 1h1v1h-1Z" />
        </g>
      </>}
      {group === 'Quantitative' && <>
        <path d="M5 0h21v1h1v1h1v1h1v27h-1v1H5v-1H4v-1H3V2h1V1h1Z" />
        <path fill={paper} d="M5 1h21v1h1v26h-1v1H5v-1H4V2h1Z" />
        <path fill={shade} d="M4 28h23v1H4Zm22-16h1v16h-1Z" />
        <path d="M6 3h19v8H6Z" />
        <path fill={paper} d="M9 4h3v6H9V9h2V7H9V6h2V5H9Zm4 5h1v1h-1Zm2-4h1V4h1v5h1v1h-3V9h1V6h-1Zm4-1h1v3h1V4h1v3h1v1h-1v2h-1V8h-2Z" />
        {[13, 18, 23].map(y => [6, 11, 16, 21].map(x => (
          <g key={x + '-' + y} transform={`translate(${x} ${y})`}>
            <path d="M0 0h4v4H0Z" />
            <path fill={paper} d={x === 21 ? 'M1 1h2v1H1Z' : 'M1 1h2v2H1Z'} />
          </g>
        )))}
      </>}
      {group === 'Practical' && <>
        <path d="M3 4h26v1h1v1h1v24H3v-1H2V5h1Z" />
        <path fill={paper} d="M3 5h26v22H3Z" />
        <path fill={shade} d="M3 5h26v5H3ZM3 25h26v2H3Zm24-14h2v14h-2Z" />
        <path d="M3 10h26v1H3Z" />
        {[7, 14, 21].map(x => (
          <g key={x} transform={`translate(${x} 0)`}>
            <path d="M1 0h2v1h1v6H3v1H1V7H0V1h1Z" />
            <path fill={paper} d="M1 1h1v5H1Z" />
          </g>
        ))}
        <path d="M8 13h7v5h-1v1h1v4H8v-2h5v-2H9v-2h4v-2H8Zm10 2h2v-2h2v8h2v2h-7v-2h3v-4h-2Z" />
      </>}
    </g>
  )
}

function Decal({ outline, tilt, children }: { outline: string; tilt: number; children: ReactNode }) {
  return (
    <g transform={`rotate(${tilt} 75 60)`} strokeWidth="3.8">
      <path d={outline} strokeWidth="10" fill={ink} transform="translate(2 4)" />
      <path d={outline} strokeWidth="10" fill={paper} stroke={paper} />
      <path d={outline} fill={paper} />
      {children}
    </g>
  )
}

function Smile({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-11-4v5M11-4v5" strokeWidth="5" />
      <path d="M-5 6q5 7 10 0" strokeWidth="3.1" />
    </g>
  )
}

export function Stickers({ group }: ArtProps) {
  switch (group) {
    case 'Reasoning': return <>
      <Decal outline="M59 76C58 67 43 63 43 44c0-40 62-42 62 0 0 18-14 20-15 32l-2 14q-14 13-27 0Z" tilt={-12}>
        <path d="M60 77q13 3 29 0M61 85q14 3 27 0" />
        <path d="M54 41q1-9 10-13" strokeWidth="3" />
        <Smile x={75} y={48} />
      </Decal>
      <path className="art-lift" d="M31 26l-7-6m4 22-8-1m92-14 7-7m-3 23 11-2" strokeWidth="4" />
    </>
    case 'Language': return <>
      <Decal outline="M51 77C18 55 40 18 76 18c54 0 57 66 4 66l-25 13 4-16Z" tilt={-9}>
        <Smile x={76} y={50} />
        <path d="M47 50q0-7 7-13" strokeWidth="3" />
      </Decal>
      <path className="art-lift" d="m113 87 8 7m-17 0 3 9m15-27 7 2" strokeWidth="4" />
    </>
    case 'Quantitative': return <>
      <Decal outline="M30 37q0-3 4-3h82q4 0 4 4v39q0 4-4 4H34q-4 0-4-4Z" tilt={-28}>
        {Array.from({ length: 9 }, (_, i) =>
          <path key={i} d={`M${39 + 9 * i} 35v${i % 2 ? 6 : 11}`} strokeWidth="3.3" />)}
        <Smile x={76} y={60} />
        <circle cx="40" cy="70" r="3" strokeWidth="3" />
      </Decal>
      <path className="art-spin" d="M46 16q0 11-10 11 10 0 10 11 0-11 10-11-10 0-10-11Zm63 62q0 8-8 8 8 0 8 8 0-8 8-8-8 0-8-8Z" fill={ink} />
    </>
    case 'Practical': return <>
      <Decal outline="M61 51C49 40 53 22 66 15v20l9 6 10-6V15c14 7 17 27 4 37l1 32c0 18-30 18-30 0Z" tilt={35}>
        <g transform="translate(75 60) scale(.72)"><Smile x={0} y={0} /></g>
        <circle cx="75" cy="84" r="5" strokeWidth="3" />
      </Decal>
      <g className="art-spin">
        <path d="m101 76 12 4 3 11-9 8-12-4-3-11Z" fill={ink} />
        <circle cx="104" cy="87.5" r="5" fill={paper} stroke="none" />
      </g>
      <path d="m48 28-7-7m15 0-2-9m-12 26-9-1" strokeWidth="4" />
    </>
  }
}

export function Stencil({ group }: ArtProps) {
  return (
    <g fill={ink} stroke="none" fillRule="evenodd">
      {group === 'Reasoning' && <>
        <path d="M40 95h70v10H40ZM39 87c4-15 19-19 27-40L47 62l-12-7V44L58 22V11l13 9c27 2 40 26 39 67H92c0-24-4-39-15-47 7 12 9 25 8 47ZM54 37a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0Z" />
      </>}
      {group === 'Language' && <>
        {[false, true].map(mirror => (
          <g key={String(mirror)} transform={mirror ? 'translate(150 0) scale(-1 1)' : ''}>
            <path d="M34 17q22 0 37 11v58Q55 75 34 75Zm-12 14h6v51q24 0 43 12v9Q51 91 22 91Z" />
          </g>
        ))}
      </>}
      {group === 'Quantitative' && <>
        <path d="M91 17h17l-49 86H42Z" />
        {[0, 1].map(i => (
          <g key={i} transform={`translate(${49 + i * 52} ${37 + i * 46}) rotate(30)`}>
            <path d="M-3-20a20 20 0 0 0 0 40V7a7 7 0 0 1 0-14ZM3-20a20 20 0 0 1 0 40V7a7 7 0 0 0 0-14Z" />
          </g>
        ))}
      </>}
      {group === 'Practical' && <g className="art-spin">
        <circle cx="75" cy="60" r="34" />
        {Array.from({ length: 8 }, (_, i) => (
          <path key={i} transform={`rotate(${45 * i} 75 60)`} d="M67 14h16l3 18H64Z" />
        ))}
        <circle cx="75" cy="60" r="26" fill={paper} />
        <path d="m58 60 7-7 7 7 13-13 7 7-20 20Z" />
      </g>}
    </g>
  )
}

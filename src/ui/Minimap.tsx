import { type BorderPoint, PATROL_CYCLE_DAYS, type ZoneId } from '../engine';

interface MinimapProps {
  activeZone: ZoneId;
  playerNormX: number;
  playerNormY: number;
  borderPoints: BorderPoint[];
  isSummerStorm?: boolean;
}

interface ZoneNode {
  id: ZoneId;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

const ZONE_NODES: readonly ZoneNode[] = [
  { id: 'meadow', label: 'Wiese', x: 74, y: 12, w: 48, h: 24 },
  { id: 'camp', label: 'Höhle', x: 10, y: 44, w: 46, h: 26 },
  { id: 'forest', label: 'Wald', x: 70, y: 44, w: 56, h: 28 },
  { id: 'road', label: 'Straße', x: 138, y: 44, w: 44, h: 24 },
  { id: 'river', label: 'Fluss', x: 74, y: 80, w: 48, h: 22 },
];

const PATROL_DOT_COORDS: Record<BorderPoint['id'], { cx: number; cy: number }> = {
  meadow_border: { cx: 112, cy: 20 },
  road_border: { cx: 162, cy: 56 },
  river_border: { cx: 112, cy: 92 },
};

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0.5;
  return Math.max(0, Math.min(1, value));
}

export function Minimap({
  activeZone,
  playerNormX,
  playerNormY,
  borderPoints,
  isSummerStorm = false,
}: MinimapProps) {
  const activeNode = ZONE_NODES.find((node) => node.id === activeZone) ?? ZONE_NODES[1];
  const dotX = activeNode.x + 6 + clamp01(playerNormX) * (activeNode.w - 12);
  const dotY = activeNode.y + 6 + clamp01(playerNormY) * (activeNode.h - 12);
  const overdueCount = borderPoints.filter(
    (bp) => bp.daysSinceMarked >= PATROL_CYCLE_DAYS,
  ).length;

  const mapSummary = isSummerStorm
    ? `Zonenübersicht: ${activeNode.label}. Sommer-Sturm sperrt die Höhle.`
    : overdueCount > 0
      ? `Zonenübersicht: ${activeNode.label}. ${overdueCount} Grenzpunkt(e) fällig.`
      : `Zonenübersicht: ${activeNode.label}. Alle Grenzen frisch markiert.`;

  return (
    <aside className={`minimap-card ${isSummerStorm ? 'minimap-card--storm' : ''}`} aria-label="Minikarte des Territoriums">
      <svg viewBox="0 0 192 110" className="minimap-svg" role="img" aria-label={mapSummary}>
        <g stroke="#6c563a" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="3 3" opacity="0.75">
          <line
            x1="56"
            y1="57"
            x2="70"
            y2="57"
            stroke={isSummerStorm ? '#3c6b88' : '#6c563a'}
          />
          <line x1="98" y1="36" x2="98" y2="44" />
          <line x1="98" y1="72" x2="98" y2="80" />
          <line x1="126" y1="57" x2="138" y2="57" />
        </g>

        {ZONE_NODES.map((node) => {
          const isActive = node.id === activeZone;
          const isStormCamp = isSummerStorm && node.id === 'camp';
          return (
            <g key={node.id}>
              <rect
                x={node.x}
                y={node.y}
                width={node.w}
                height={node.h}
                rx={6}
                fill={
                  isStormCamp
                    ? '#89a7b8'
                    : isActive
                      ? '#8ea86d'
                      : '#d9c9a2'
                }
                stroke={
                  isStormCamp
                    ? '#234559'
                    : isActive
                      ? '#344c28'
                      : '#7b6447'
                }
                strokeWidth={isActive || isStormCamp ? 2.2 : 1.2}
              />
              <text
                x={node.x + node.w / 2}
                y={node.y + node.h / 2 + 3.5}
                textAnchor="middle"
                fontSize="8.5"
                fontFamily="Georgia, serif"
                fontWeight={isActive ? 'bold' : 'normal'}
                fill={isStormCamp ? '#122633' : isActive ? '#1f2b19' : '#4a3d2e'}
              >
                {node.label}
              </text>
            </g>
          );
        })}

        {isSummerStorm && (
          <g stroke="#8e281d" strokeWidth="2.2" strokeLinecap="round" aria-label="Höhlenausgang gesperrt">
            <line x1="60" y1="53" x2="66" y2="61" />
            <line x1="66" y1="53" x2="60" y2="61" />
          </g>
        )}

        {borderPoints.map((bp) => {
          const coord = PATROL_DOT_COORDS[bp.id];
          const isOverdue = bp.daysSinceMarked >= PATROL_CYCLE_DAYS;
          const r = 3.6;
          const points = `${coord.cx},${coord.cy - r} ${coord.cx + r},${coord.cy} ${coord.cx},${coord.cy + r} ${coord.cx - r},${coord.cy}`;
          return (
            <polygon
              key={bp.id}
              points={points}
              fill={isOverdue ? '#c93e2b' : '#4f8a42'}
              stroke="#241d16"
              strokeWidth="1"
            >
              <title>
                {bp.label}: {isOverdue ? `Fällig (${bp.daysSinceMarked} Tage)` : 'Frisch markiert'}
              </title>
            </polygon>
          );
        })}

        <circle
          cx={dotX}
          cy={dotY}
          r="4.8"
          fill="#c45132"
          stroke="#fff8e6"
          strokeWidth="1.8"
        >
          <title>Deine Position</title>
        </circle>
      </svg>
      <div className="minimap-legend" aria-hidden="true">
        <span className="minimap-legend-item">
          <span className="minimap-swatch minimap-swatch--player" />
          Du
        </span>
        <span className="minimap-legend-item">
          <span className={`minimap-swatch minimap-swatch--diamond ${overdueCount > 0 ? 'minimap-swatch--overdue' : ''}`} />
          {overdueCount > 0 ? `${overdueCount} fällig` : 'Grenzen ok'}
        </span>
      </div>
    </aside>
  );
}

'use client'

import { useMemo } from 'react'
import { HexTile, Vertex, Edge, Harbor, PlayerColor, NUMBER_PROBABILITIES } from '@/lib/game/types'

interface CatanBoardProps {
  hexes: HexTile[]
  vertices: Record<string, Vertex>
  edges: Record<string, Edge>
  harbors: Harbor[]
  robberPosition: number
  onHexClick?: (hexId: number) => void
  onVertexClick?: (vertexId: string) => void
  onEdgeClick?: (edgeId: string) => void
  highlightVertices?: string[]
  highlightEdges?: string[]
  selectedHex?: number
  buildMode?: 'settlement' | 'city' | 'road' | null
  currentPlayerId?: string
}

// Hex geometry - BIGGER hexagons
const HEX_SIZE = 70
const BOARD_WIDTH = 900
const BOARD_HEIGHT = 800
const CENTER_X = 450
const CENTER_Y = 400

// Resource colors - more vibrant
const TERRAIN_CONFIG: Record<string, { fill: string; stroke: string; icon: string; label: string }> = {
  forest: { fill: '#228B22', stroke: '#1a6b1a', icon: '🌲', label: 'Lumber' },
  hills: { fill: '#CD853F', stroke: '#a06830', icon: '🧱', label: 'Brick' },
  pasture: { fill: '#90EE90', stroke: '#70cc70', icon: '🐑', label: 'Wool' },
  fields: { fill: '#FFD700', stroke: '#ccac00', icon: '🌾', label: 'Grain' },
  mountains: { fill: '#808080', stroke: '#606060', icon: '⛰️', label: 'Ore' },
  desert: { fill: '#DEB887', stroke: '#b8956d', icon: '🏜️', label: 'Desert' },
}

// Player color to CSS
const PLAYER_COLORS: Record<PlayerColor, string> = {
  RED: '#E11D48',
  BLUE: '#2563EB',
  GREEN: '#16A34A',
  YELLOW: '#F59E0B',
  PURPLE: '#7C3AED',
  CYAN: '#06B6D4',
  ORANGE: '#EA580C',
  PINK: '#EC4899',
}

// Harbor resource icons
const HARBOR_ICONS: Record<string, string> = {
  lumber: '🌲',
  brick: '🧱',
  wool: '🐑',
  grain: '🌾',
  ore: '⛰️',
}

function getHexPoints(centerX: number, centerY: number, size: number = HEX_SIZE): string {
  const points = []
  for (let i = 0; i < 6; i++) {
    // Pointy-top hexagon: vertices at 30°, 90°, 150°, 210°, 270°, 330°
    const angle = (Math.PI / 180) * (60 * i + 30)
    points.push(`${centerX + size * Math.cos(angle)},${centerY + size * Math.sin(angle)}`)
  }
  return points.join(' ')
}

// Get vertex positions for a hex
function getHexVertexPositions(centerX: number, centerY: number, size: number = HEX_SIZE): { x: number; y: number }[] {
  const verts = []
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 180) * (60 * i + 30)
    verts.push({
      x: centerX + size * Math.cos(angle),
      y: centerY + size * Math.sin(angle)
    })
  }
  return verts
}

export default function CatanBoard({
  hexes,
  vertices,
  edges,
  harbors,
  robberPosition,
  onHexClick,
  onVertexClick,
  onEdgeClick,
  highlightVertices = [],
  highlightEdges = [],
  selectedHex,
  buildMode,
  currentPlayerId
}: CatanBoardProps) {
  
  // Sort edges and vertices for rendering order
  const sortedEdges = useMemo(() => Object.values(edges), [edges])
  const sortedVertices = useMemo(() => Object.values(vertices), [vertices])
  
  // Get outer vertices (those with less than 3 adjacent hexes)
  const outerVertexIds = useMemo(() => {
    return sortedVertices.filter(v => v.hexes.length < 3).map(v => v.id)
  }, [sortedVertices])
  
  return (
    <svg 
      viewBox={`0 0 ${BOARD_WIDTH} ${BOARD_HEIGHT}`}
      className="w-full h-full"
      style={{ maxWidth: '900px', maxHeight: '800px' }}
    >
      {/* Definitions */}
      <defs>
        {/* Drop shadow for hexes */}
        <filter id="hexShadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="2" stdDeviation="3" floodOpacity="0.4" />
        </filter>
        
        {/* Glow effect for highlights */}
        <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        {/* Boat shadow */}
        <filter id="boatShadow" x="-50%" y="-50%" width="200%" height="200%">
          <feDropShadow dx="2" dy="2" stdDeviation="2" floodOpacity="0.5" />
        </filter>
      </defs>
      
      {/* Full ocean background */}
      <rect x="0" y="0" width={BOARD_WIDTH} height={BOARD_HEIGHT} fill="#4A90D9" />
      
      {/* Outer harbor circle - dashed */}
      <circle 
        cx={CENTER_X} 
        cy={CENTER_Y} 
        r={340} 
        fill="none" 
        stroke="#6BB3E8" 
        strokeWidth="3" 
        strokeDasharray="15,10" 
        opacity="0.8" 
      />
      
      {/* Harbors - positioned on the outer circle */}
      {harbors.map((harbor) => {
        // Find nearest vertices for bridges
        const nearbyVertices = harbor.vertices
          .map(vId => vertices[vId])
          .filter(v => v)
        
        return (
          <g key={harbor.id}>
            {/* Bridges to shore */}
            {nearbyVertices.map((vertex, i) => {
              if (!vertex) return null
              return (
                <g key={`bridge-${harbor.id}-${i}`}>
                  {/* Bridge planks */}
                  <line
                    x1={harbor.x}
                    y1={harbor.y}
                    x2={vertex.x}
                    y2={vertex.y}
                    stroke="#8B4513"
                    strokeWidth="6"
                    strokeLinecap="round"
                  />
                  <line
                    x1={harbor.x}
                    y1={harbor.y}
                    x2={vertex.x}
                    y2={vertex.y}
                    stroke="#A0522D"
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeDasharray="8,4"
                  />
                </g>
              )
            })}
            
            {/* Boat */}
            <g transform={`translate(${harbor.x}, ${harbor.y})`} filter="url(#boatShadow)">
              {/* Boat hull */}
              <ellipse rx="32" ry="16" fill="#8B4513" stroke="#5D3A1A" strokeWidth="2" />
              <ellipse rx="26" ry="10" cy="-2" fill="#A0522D" />
              
              {/* Mast */}
              <line x1="0" y1="-2" x2="0" y2="-32" stroke="#5D3A1A" strokeWidth="3" />
              
              {/* Sail */}
              <path d="M 2 -30 Q 16 -18 2 -6" fill="#FFFEF0" stroke="#D4A12A" strokeWidth="1" />
              
              {/* Trade box on boat */}
              <rect x="-20" y="3" width="40" height="20" rx="3" fill="#FFFEF0" stroke="#D4A12A" strokeWidth="2" />
              
              {/* Trade ratio text */}
              <text 
                x="0" 
                y="16" 
                textAnchor="middle" 
                fontSize="12" 
                fontWeight="bold"
                fill="#5D4020"
              >
                {harbor.type}
              </text>
              
              {/* Resource icon above boat */}
              <text 
                x="0" 
                y="-40" 
                textAnchor="middle" 
                fontSize="20"
              >
                {harbor.resource ? HARBOR_ICONS[harbor.resource] : '⛵'}
              </text>
            </g>
          </g>
        )
      })}
      
      {/* Hex tiles */}
      {hexes.map((hex) => {
        const config = TERRAIN_CONFIG[hex.type]
        const isSelected = selectedHex === hex.id
        const isRedNumber = hex.number === 6 || hex.number === 8
        const dots = hex.number ? NUMBER_PROBABILITIES[hex.number] : 0
        
        // Use the stored pixel coordinates from hex
        const x = hex.x || CENTER_X
        const y = hex.y || CENTER_Y
        
        return (
          <g 
            key={hex.id}
            onClick={() => onHexClick?.(hex.id)}
            className="cursor-pointer"
          >
            {/* Hex background */}
            <polygon
              points={getHexPoints(x, y)}
              fill={config.fill}
              stroke={isSelected ? '#38BDF8' : config.stroke}
              strokeWidth={isSelected ? 4 : 3}
              filter="url(#hexShadow)"
            />
            
            {/* Resource icon - MORE VISIBLE */}
            <text
              x={x}
              y={y + (hex.number ? 28 : 5)}
              textAnchor="middle"
              fontSize="36"
              opacity="0.85"
              style={{ filter: 'drop-shadow(1px 1px 2px rgba(0,0,0,0.5))' }}
            >
              {config.icon}
            </text>
            
            {/* Number token */}
            {hex.number && !hex.hasRobber && (
              <g>
                {/* Token circle - larger */}
                <circle
                  cx={x}
                  cy={y - 5}
                  r={22}
                  fill="#FEF9E7"
                  stroke="#C9A227"
                  strokeWidth="3"
                />
                {/* Number */}
                <text
                  x={x}
                  y={y - 3}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fontSize="22"
                  fontWeight="bold"
                  fill={isRedNumber ? '#DC2626' : '#1F2937'}
                >
                  {hex.number}
                </text>
                {/* Probability dots */}
                <g>
                  {Array.from({ length: dots }).map((_, i) => (
                    <circle
                      key={i}
                      cx={x - (dots - 1) * 4 + i * 8}
                      cy={y + 12}
                      r={2.5}
                      fill={isRedNumber ? '#DC2626' : '#6B7280'}
                    />
                  ))}
                </g>
              </g>
            )}
            
            {/* BIGGER Robber */}
            {hex.hasRobber && (
              <g>
                {/* Robber silhouette */}
                <ellipse
                  cx={x}
                  cy={y + 10}
                  rx={20}
                  ry={30}
                  fill="#1F2937"
                />
                <circle
                  cx={x}
                  cy={y - 22}
                  r={18}
                  fill="#1F2937"
                />
                {/* Ninja emoji - BIGGER */}
                <text
                  x={x}
                  y={y - 18}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fontSize="28"
                >
                  🥷
                </text>
                {/* Robber label */}
                <text
                  x={x}
                  y={y + 38}
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight="bold"
                  fill="#FEF3C7"
                  style={{ filter: 'drop-shadow(1px 1px 1px rgba(0,0,0,0.8))' }}
                >
                  ROBBER
                </text>
              </g>
            )}
          </g>
        )
      })}
      
      {/* Roads (edges) */}
      {sortedEdges.map((edge) => {
        const isHighlighted = highlightEdges.includes(edge.id)
        const hasRoad = edge.road.playerId !== null
        const roadColor = edge.road.color ? PLAYER_COLORS[edge.road.color] : null
        
        // Only show if has road or is highlighted
        if (!hasRoad && !isHighlighted && buildMode !== 'road') return null
        
        return (
          <g 
            key={edge.id}
            onClick={() => onEdgeClick?.(edge.id)}
            className={isHighlighted || buildMode === 'road' ? 'cursor-pointer' : ''}
          >
            {/* Clickable area */}
            {(isHighlighted || buildMode === 'road') && !hasRoad && (
              <line
                x1={edge.x1}
                y1={edge.y1}
                x2={edge.x2}
                y2={edge.y2}
                stroke="transparent"
                strokeWidth="24"
              />
            )}
            
            {/* Road highlight */}
            {isHighlighted && !hasRoad && (
              <line
                x1={edge.x1}
                y1={edge.y1}
                x2={edge.x2}
                y2={edge.y2}
                stroke="#38BDF8"
                strokeWidth="10"
                strokeLinecap="round"
                opacity="0.6"
                filter="url(#glow)"
              />
            )}
            
            {/* Actual road */}
            {hasRoad && roadColor && (
              <>
                <line
                  x1={edge.x1}
                  y1={edge.y1}
                  x2={edge.x2}
                  y2={edge.y2}
                  stroke="#1F2937"
                  strokeWidth="12"
                  strokeLinecap="round"
                />
                <line
                  x1={edge.x1}
                  y1={edge.y1}
                  x2={edge.x2}
                  y2={edge.y2}
                  stroke={roadColor}
                  strokeWidth="9"
                  strokeLinecap="round"
                />
              </>
            )}
          </g>
        )
      })}
      
      {/* ALL Vertices - Connection points ON the hex edges */}
      {sortedVertices.map((vertex) => {
        const isHighlighted = highlightVertices.includes(vertex.id)
        const hasBuilding = vertex.building.type !== null
        const buildingColor = vertex.building.color ? PLAYER_COLORS[vertex.building.color] : null
        const isOuterVertex = outerVertexIds.includes(vertex.id)
        
        return (
          <g
            key={vertex.id}
            onClick={() => onVertexClick?.(vertex.id)}
            className={isHighlighted || buildMode ? 'cursor-pointer' : ''}
            transform={`translate(${vertex.x}, ${vertex.y})`}
          >
            {/* Always show vertex connection point - now properly positioned */}
            {!hasBuilding && (
              <circle
                r={isHighlighted ? 14 : 8}
                fill={isHighlighted ? '#38BDF8' : (isOuterVertex ? '#A0522D' : '#4A5568')}
                stroke={isHighlighted ? '#FFFFFF' : '#2D3748'}
                strokeWidth={isHighlighted ? 3 : 2}
                opacity={isHighlighted ? 0.9 : 0.8}
                filter={isHighlighted ? 'url(#glow)' : undefined}
              />
            )}
            
            {/* Settlement */}
            {vertex.building.type === 'settlement' && buildingColor && (
              <g filter="url(#hexShadow)">
                {/* House shape */}
                <path
                  d="M 0 -16 L 14 -4 L 14 12 L -14 12 L -14 -4 Z"
                  fill={buildingColor}
                  stroke="#1F2937"
                  strokeWidth="2"
                />
                {/* Roof highlight */}
                <path
                  d="M 0 -16 L 14 -4 L -14 -4 Z"
                  fill={buildingColor}
                  stroke="#1F2937"
                  strokeWidth="2"
                  style={{ filter: 'brightness(1.3)' }}
                />
              </g>
            )}
            
            {/* City */}
            {vertex.building.type === 'city' && buildingColor && (
              <g filter="url(#hexShadow)">
                {/* Main building */}
                <rect
                  x="-16"
                  y="-12"
                  width="32"
                  height="28"
                  fill={buildingColor}
                  stroke="#1F2937"
                  strokeWidth="2"
                />
                {/* Tower */}
                <rect
                  x="-8"
                  y="-26"
                  width="16"
                  height="16"
                  fill={buildingColor}
                  stroke="#1F2937"
                  strokeWidth="2"
                />
                {/* Tower top */}
                <path
                  d="M 0 -32 L 10 -26 L -10 -26 Z"
                  fill={buildingColor}
                  stroke="#1F2937"
                  strokeWidth="2"
                  style={{ filter: 'brightness(1.3)' }}
                />
              </g>
            )}
          </g>
        )
      })}
    </svg>
  )
}

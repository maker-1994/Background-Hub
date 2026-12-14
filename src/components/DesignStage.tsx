import React, { useEffect, useMemo, useRef, useState } from 'react';
import { RotateCw } from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import { buildOrnamentSvgDataUrl } from '../data/ornaments';
import type { CanvasElement, DesignProject } from '../types/studio';
import { AnimationCanvas } from './AnimationCanvas';

interface DesignStageProps {
  project: DesignProject;
  interactive?: boolean;
  showGrid?: boolean;
  selectedElementId?: string | null;
  onSelectElement?: (id: string | null) => void;
  onChangeElement?: (id: string, updates: Partial<CanvasElement>, pushHistory?: boolean) => void;
  onDoubleClickText?: (id: string) => void;
  className?: string;
}

export const DesignStage: React.FC<DesignStageProps> = ({
  project,
  interactive = false,
  showGrid = false,
  selectedElementId = null,
  onSelectElement,
  onChangeElement,
  onDoubleClickText,
  className = '',
}) => {
  const { resolveMediaUrl, pushUndoSnapshot } = useStudio();
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [resolvedBgUrl, setResolvedBgUrl] = useState<string | null>(null);
  const [resolvedElementUrls, setResolvedElementUrls] = useState<Record<string, string>>({});
  const [snapGuides, setSnapGuides] = useState<{ x: boolean; y: boolean }>({ x: false, y: false });

  useEffect(() => {
    let active = true;
    if (project.background.type === 'image') {
      void resolveMediaUrl({
        url: project.background.imageUrl,
        localId: project.background.imageLocalId,
      }).then((u) => {
        if (active) setResolvedBgUrl(u);
      });
    } else {
      setResolvedBgUrl(null);
    }
    return () => {
      active = false;
    };
  }, [
    project.background.type,
    project.background.imageUrl,
    project.background.imageLocalId,
    resolveMediaUrl,
  ]);

  useEffect(() => {
    let active = true;
    const imgElements = project.elements.filter((el) => el.type === 'image');
    Promise.all(
      imgElements.map(async (el) => {
        const url = await resolveMediaUrl({
          url: el.src,
          localId: el.localId,
        });
        return [el.id, url] as const;
      })
    ).then((pairs) => {
      if (!active) return;
      const map: Record<string, string> = {};
      for (const [id, url] of pairs) {
        if (url) map[id] = url;
      }
      setResolvedElementUrls(map);
    });
    return () => {
      active = false;
    };
  }, [project.elements, resolveMediaUrl]);

  const backgroundStyle = useMemo<React.CSSProperties>(() => {
    const bg = project.background;
    if (bg.type === 'gradient') {
      const stops = bg.gradientStops.filter(Boolean).join(', ');
      return {
        backgroundColor: bg.solidColor,
        backgroundImage:
          bg.gradientType === 'radial'
            ? `radial-gradient(circle at center, ${stops})`
            : `linear-gradient(${bg.gradientAngle}deg, ${stops})`,
      };
    }
    return {
      backgroundColor: bg.solidColor || '#070b14',
    };
  }, [project.background]);

  const startPointerAction = (
    e: React.PointerEvent,
    el: CanvasElement,
    mode: 'move' | 'resize-se' | 'rotate'
  ) => {
    if (!interactive || !stageRef.current || el.locked) return;
    e.stopPropagation();
    onSelectElement?.(el.id);

    const rect = stageRef.current.getBoundingClientRect();
    const startX = e.clientX;
    const startY = e.clientY;
    const origX = el.x;
    const origY = el.y;
    const origW = el.width;
    const origH = el.height;

    const cxPx = rect.left + ((origX + origW / 2) / 100) * rect.width;
    const cyPx = rect.top + ((origY + origH / 2) / 100) * rect.height;
    let hasPushedHistory = false;

    const handleMove = (ev: PointerEvent) => {
      const movedEnough =
        Math.abs(ev.clientX - startX) > 2 || Math.abs(ev.clientY - startY) > 2;
      if (!movedEnough) return;

      if (!hasPushedHistory) {
        pushUndoSnapshot();
        hasPushedHistory = true;
      }

      const dxPct = ((ev.clientX - startX) / rect.width) * 100;
      const dyPct = ((ev.clientY - startY) / rect.height) * 100;

      if (mode === 'move') {
        let nextX = Math.max(-20, Math.min(95, origX + dxPct));
        let nextY = Math.max(-20, Math.min(95, origY + dyPct));

        const centerX = nextX + origW / 2;
        const centerY = nextY + origH / 2;
        const snapX = Math.abs(centerX - 50) < 1.5;
        const snapY = Math.abs(centerY - 50) < 1.5;
        if (snapX) nextX = 50 - origW / 2;
        if (snapY) nextY = 50 - origH / 2;
        setSnapGuides({ x: snapX, y: snapY });

        onChangeElement?.(el.id, { x: Number(nextX.toFixed(2)), y: Number(nextY.toFixed(2)) }, false);
      } else if (mode === 'resize-se') {
        const nextW = Math.max(4, Math.min(100, origW + dxPct));
        const nextH = Math.max(2, Math.min(100, origH + dyPct));
        onChangeElement?.(el.id, { width: Number(nextW.toFixed(2)), height: Number(nextH.toFixed(2)) }, false);
      } else if (mode === 'rotate') {
        const angleRad = Math.atan2(ev.clientY - cyPx, ev.clientX - cxPx);
        const deg = Math.round(((angleRad * 180) / Math.PI + 90 + 360) % 360);
        onChangeElement?.(el.id, { rotation: deg }, false);
      }
    };

    const handleUp = () => {
      setSnapGuides({ x: false, y: false });
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
  };

  const sortedElements = useMemo(
    () => [...project.elements].sort((a, b) => a.zIndex - b.zIndex),
    [project.elements]
  );

  const stageAspectStyle: React.CSSProperties = {
    aspectRatio: `${project.width || 1920} / ${project.height || 1080}`,
    containerType: 'inline-size',
  };

  return (
    <div
      ref={stageRef}
      style={{ ...stageAspectStyle, ...backgroundStyle }}
      onClick={() => interactive && onSelectElement?.(null)}
      className={`relative overflow-hidden select-none shadow-2xl ${className}`}
    >
      {/* Background Image Layer */}
      {project.background.type === 'image' && resolvedBgUrl && (
        <img
          src={resolvedBgUrl}
          alt={project.name}
          referrerPolicy="no-referrer"
          style={{ opacity: project.background.imageOpacity ?? 1 }}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover"
        />
      )}

      {/* Overlay Scrim */}
      {project.background.overlayOpacity > 0 && (
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundColor: project.background.overlayColor || '#000000',
            opacity: project.background.overlayOpacity,
          }}
        />
      )}

      {/* Real-Time Canvas Animation Layer */}
      <div className="pointer-events-none absolute inset-0 z-10">
        <AnimationCanvas config={project.animation} />
      </div>

      {/* Optional LED Safe-Area & Rule-of-Thirds Grid */}
      {interactive && showGrid && (
        <div className="pointer-events-none absolute inset-0 z-40">
          <div className="absolute inset-x-0 top-1/3 h-px bg-white/15" />
          <div className="absolute inset-x-0 top-2/3 h-px bg-white/15" />
          <div className="absolute inset-y-0 left-1/3 w-px bg-white/15" />
          <div className="absolute inset-y-0 left-2/3 w-px bg-white/15" />
          <div className="absolute inset-y-0 left-1/2 w-px border-l border-dashed border-indigo-300/35" />
          <div className="absolute inset-x-0 top-1/2 h-px border-t border-dashed border-indigo-300/35" />
          <div className="absolute inset-[5%] border border-dashed border-emerald-300/45" />
          <div className="absolute inset-[10%] border border-dashed border-amber-300/40" />
        </div>
      )}

      {/* Snap Alignment Guides */}
      {interactive && snapGuides.x && (
        <div className="pointer-events-none absolute inset-y-0 left-1/2 z-50 w-px bg-indigo-400/80" />
      )}
      {interactive && snapGuides.y && (
        <div className="pointer-events-none absolute inset-x-0 top-1/2 z-50 h-px bg-indigo-400/80" />
      )}

      {/* Interactive / Visual Elements */}
      <div className="absolute inset-0 z-20">
        {sortedElements.map((el) => {
          const isSelected = interactive && selectedElementId === el.id;
          return (
            <div
              key={el.id}
              onPointerDown={(e) => startPointerAction(e, el, 'move')}
              onClick={(e) => {
                if (interactive) {
                  e.stopPropagation();
                  onSelectElement?.(el.id);
                }
              }}
              onDoubleClick={(e) => {
                if (interactive && el.type === 'text') {
                  e.stopPropagation();
                  onDoubleClickText?.(el.id);
                }
              }}
              style={{
                left: `${el.x}%`,
                top: `${el.y}%`,
                width: `${el.width}%`,
                height: `${el.height}%`,
                opacity: el.opacity,
                transform: `rotate(${el.rotation}deg)`,
                zIndex: el.zIndex,
              }}
              className={`absolute flex items-center justify-center ${
                interactive ? 'cursor-move' : 'pointer-events-none'
              } ${
                isSelected
                  ? 'ring-2 ring-indigo-400 ring-offset-1 ring-offset-transparent'
                  : interactive
                  ? 'hover:ring-1 hover:ring-indigo-400/50'
                  : ''
              }`}
            >
              {el.type === 'text' && (() => {
                const eff = el.textEffect || 'none';
                const effColor = el.textEffectColor || '#38bdf8';
                const effInt = el.textEffectIntensity ?? 1;
                const animType = el.textAnimation || 'none';
                const animSpeed = Math.max(0.4, Math.min(2.5, el.textAnimationSpeed ?? 1));
                const animDelay = Math.max(0, Math.min(5, el.textAnimationDelay ?? 0));
                const isEntrance =
                  animType === 'fade-up' ||
                  animType === 'fade-down' ||
                  animType === 'zoom-in' ||
                  animType === 'typewriter' ||
                  animType === 'tracking-expand' ||
                  animType === 'slide-left' ||
                  animType === 'slide-right';
                const loopAnim = el.textAnimationLoop !== undefined ? el.textAnimationLoop : !isEntrance;
                const baseDur = isEntrance ? 1.1 : animType === 'shimmer' ? 3.2 : 2.8;
                const computedDur = `${(baseDur / animSpeed).toFixed(2)}s`;

                let textShadowVal = el.textShadow ? '0 0.25cqw 1cqw rgba(0,0,0,0.65)' : 'none';
                let backgroundImageVal: string | undefined;
                let colorVal = el.color || '#f8fafc';
                let strokeStyle: string | undefined;
                let boxClass = '';
                const boxStyle: React.CSSProperties = {};

                if (eff === 'neon-glow') {
                  const spread = (0.9 * effInt).toFixed(2);
                  const outer = (2.1 * effInt).toFixed(2);
                  textShadowVal = `0 0 ${spread}cqw ${effColor}, 0 0 ${outer}cqw ${effColor}, 0 0 ${(3.2 * effInt).toFixed(2)}cqw ${effColor}`;
                } else if (eff === 'soft-bloom') {
                  textShadowVal = `0 0 ${(1.6 * effInt).toFixed(2)}cqw ${effColor}, 0 0.3cqw 1cqw rgba(0,0,0,0.5)`;
                } else if (eff === 'outline') {
                  strokeStyle = `clamp(0.8px, ${(0.14 * effInt).toFixed(3)}cqw, 4px) ${effColor}`;
                } else if (eff === 'shadow-3d') {
                  const s = 0.08 * effInt;
                  textShadowVal = [1, 2, 3, 4, 5]
                    .map((n) => `${(s * n).toFixed(2)}cqw ${(s * n).toFixed(2)}cqw 0 ${effColor}`)
                    .join(', ') + (el.textShadow ? ', 0 0.6cqw 1.4cqw rgba(0,0,0,0.6)' : '');
                } else if (eff === 'retro-split') {
                  const o = (0.18 * effInt).toFixed(2);
                  textShadowVal = `-${o}cqw -${(0.08 * effInt).toFixed(2)}cqw 0 #22d3ee, ${o}cqw ${(0.08 * effInt).toFixed(2)}cqw 0 ${effColor}`;
                } else if (eff === 'gradient-gold') {
                  backgroundImageVal = 'linear-gradient(125deg, #fef08a 0%, #f59e0b 35%, #fffbeb 52%, #d97706 78%, #fde047 100%)';
                } else if (eff === 'gradient-sunset') {
                  backgroundImageVal = `linear-gradient(125deg, #fde047 0%, #fb7185 45%, ${effColor} 100%)`;
                } else if (eff === 'gradient-cyber') {
                  backgroundImageVal = `linear-gradient(125deg, #22d3ee 0%, #818cf8 50%, ${effColor} 100%)`;
                } else if (eff === 'gradient-royal') {
                  backgroundImageVal = `linear-gradient(125deg, #e0e7ff 0%, #a5b4fc 36%, ${effColor} 72%, #c7d2fe 100%)`;
                } else if (eff === 'metallic') {
                  backgroundImageVal = 'linear-gradient(180deg, #ffffff 0%, #cbd5e1 44%, #64748b 52%, #e2e8f0 84%, #94a3b8 100%)';
                } else if (eff === 'glass-badge') {
                  boxClass = 'rounded-2xl border border-white/25 bg-slate-950/45 backdrop-blur-md px-[1.1cqw] py-[0.45cqw] shadow-lg';
                  boxStyle.borderColor = `${effColor}55`;
                } else if (eff === 'solid-badge') {
                  boxClass = 'rounded-xl px-[1.2cqw] py-[0.5cqw] shadow-lg';
                  boxStyle.backgroundColor = effColor;
                }

                if (animType === 'shimmer' && !backgroundImageVal) {
                  backgroundImageVal = `linear-gradient(110deg, ${colorVal} 0%, ${colorVal} 38%, #ffffff 50%, ${colorVal} 62%, ${colorVal} 100%)`;
                }

                const usesBgClip = Boolean(backgroundImageVal);
                if (usesBgClip) {
                  colorVal = 'transparent';
                }

                const animClass =
                  animType !== 'none' ? `es-text-anim es-text-${animType}` : '';

                const animVars: React.CSSProperties =
                  animType !== 'none'
                    ? ({
                        '--es-txt-dur': computedDur,
                        '--es-txt-delay': `${animDelay}s`,
                        '--es-txt-iter': loopAnim ? 'infinite' : '1',
                      } as React.CSSProperties)
                    : {};

                return (
                  <div
                    className={`flex h-full w-full items-center overflow-visible px-1 ${animClass}`}
                    style={{
                      ...animVars,
                      fontFamily: `"${el.fontFamily || 'Plus Jakarta Sans'}", sans-serif`,
                      fontSize: `clamp(5px, ${((el.fontSize || 48) / (project.width || 1920)) * 100}cqw, 240px)`,
                      fontWeight: el.fontWeight || '600',
                      lineHeight: el.lineHeight || 1.2,
                      textTransform: el.textTransform || 'none',
                      textAlign: el.textAlign || 'center',
                      justifyContent:
                        el.textAlign === 'left'
                          ? 'flex-start'
                          : el.textAlign === 'right'
                          ? 'flex-end'
                          : 'center',
                      letterSpacing: `${((el.letterSpacing || 0) / (project.width || 1920)) * 100}cqw`,
                    }}
                  >
                    <span
                      className={`whitespace-pre-line break-words ${boxClass ? 'inline-block max-w-full ' + boxClass : 'w-full'}`}
                      style={{
                        ...boxStyle,
                        color: colorVal,
                        textShadow: usesBgClip ? undefined : textShadowVal,
                        WebkitTextStroke: strokeStyle,
                        backgroundImage: backgroundImageVal,
                        backgroundSize: animType === 'shimmer' ? '220% 100%' : backgroundImageVal ? '100% 100%' : undefined,
                        WebkitBackgroundClip: usesBgClip ? 'text' : undefined,
                        backgroundClip: usesBgClip ? 'text' : undefined,
                        filter:
                          usesBgClip && el.textShadow
                            ? 'drop-shadow(0 0.25cqw 0.8cqw rgba(0,0,0,0.65))'
                            : undefined,
                      }}
                    >
                      {el.text}
                    </span>
                  </div>
                );
              })()}

              {el.type === 'image' && resolvedElementUrls[el.id] && (
                <img
                  src={resolvedElementUrls[el.id]}
                  alt={el.name}
                  referrerPolicy="no-referrer"
                  style={{
                    objectFit: el.objectFit || 'contain',
                    borderRadius: el.borderRadius ? `${el.borderRadius}px` : undefined,
                  }}
                  className="pointer-events-none h-full w-full"
                />
              )}

              {el.type === 'ornament' && el.ornamentId && (
                <img
                  src={buildOrnamentSvgDataUrl(el.ornamentId, el.accentColor || '#818cf8')}
                  alt={el.name}
                  className="pointer-events-none h-full w-full object-contain"
                />
              )}

              {el.type === 'shape' && (
                <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none h-full w-full">
                  {el.shapeVariant === 'circle' && (
                    <ellipse
                      cx="50"
                      cy="50"
                      rx="47"
                      ry="47"
                      fill={el.fillColor || 'rgba(99,102,241,0.25)'}
                      stroke={el.strokeColor || '#818cf8'}
                      strokeWidth={el.strokeWidth ?? 2}
                    />
                  )}
                  {el.shapeVariant === 'triangle' && (
                    <polygon
                      points="50,4 96,94 4,94"
                      fill={el.fillColor || 'rgba(99,102,241,0.25)'}
                      stroke={el.strokeColor || '#818cf8'}
                      strokeWidth={el.strokeWidth ?? 2}
                    />
                  )}
                  {el.shapeVariant === 'diamond' && (
                    <polygon
                      points="50,4 96,50 50,96 4,50"
                      fill={el.fillColor || 'rgba(99,102,241,0.25)'}
                      stroke={el.strokeColor || '#818cf8'}
                      strokeWidth={el.strokeWidth ?? 2}
                    />
                  )}
                  {el.shapeVariant === 'hexagon' && (
                    <polygon
                      points="25,6 75,6 97,50 75,94 25,94 3,50"
                      fill={el.fillColor || 'rgba(99,102,241,0.25)'}
                      stroke={el.strokeColor || '#818cf8'}
                      strokeWidth={el.strokeWidth ?? 2}
                    />
                  )}
                  {el.shapeVariant === 'star' && (
                    <polygon
                      points="50,4 62,36 96,36 69,57 79,92 50,71 21,92 31,57 4,36 38,36"
                      fill={el.fillColor || 'rgba(99,102,241,0.25)'}
                      stroke={el.strokeColor || '#818cf8'}
                      strokeWidth={el.strokeWidth ?? 2}
                    />
                  )}
                  {(el.shapeVariant === 'rectangle' || el.shapeVariant === 'frame' || !el.shapeVariant) && (
                    <rect
                      x="2"
                      y="2"
                      width="96"
                      height="96"
                      fill={el.shapeVariant === 'frame' ? 'none' : el.fillColor || 'rgba(99,102,241,0.25)'}
                      stroke={el.strokeColor || '#818cf8'}
                      strokeWidth={el.strokeWidth ?? 2}
                    />
                  )}
                </svg>
              )}

              {el.type === 'line' && (
                <div className="pointer-events-none flex h-full w-full items-center">
                  {el.lineVariant === 'gradient' ? (
                    <div
                      className="w-full"
                      style={{
                        height: `${Math.max(2, el.strokeWidth || 3)}px`,
                        background: `linear-gradient(90deg, transparent, ${el.strokeColor || '#818cf8'}, transparent)`,
                      }}
                    />
                  ) : el.lineVariant === 'double' ? (
                    <div className="flex w-full flex-col gap-1">
                      <div style={{ height: `${Math.max(1.5, (el.strokeWidth || 3) * 0.6)}px`, backgroundColor: el.strokeColor || '#818cf8' }} />
                      <div style={{ height: `${Math.max(1.5, (el.strokeWidth || 3) * 0.6)}px`, backgroundColor: el.strokeColor || '#818cf8' }} />
                    </div>
                  ) : el.lineVariant === 'brackets' ? (
                    <div
                      className="flex h-full w-full items-center justify-between"
                      style={{
                        borderLeft: `${Math.max(2, el.strokeWidth || 3)}px solid ${el.strokeColor || '#818cf8'}`,
                        borderRight: `${Math.max(2, el.strokeWidth || 3)}px solid ${el.strokeColor || '#818cf8'}`,
                      }}
                    >
                      <div
                        className="w-full"
                        style={{
                          height: `${Math.max(2, el.strokeWidth || 3)}px`,
                          backgroundColor: el.strokeColor || '#818cf8',
                        }}
                      />
                    </div>
                  ) : (
                    <div
                      className="w-full"
                      style={{
                        borderTopStyle: el.lineVariant === 'dashed' ? 'dashed' : 'solid',
                        borderTopWidth: `${Math.max(2, el.strokeWidth || 3)}px`,
                        borderTopColor: el.strokeColor || '#818cf8',
                      }}
                    />
                  )}
                </div>
              )}

              {/* Selection Handles */}
              {isSelected && (
                <>
                  <button
                    type="button"
                    aria-label="Putar elemen"
                    onPointerDown={(e) => startPointerAction(e, el, 'rotate')}
                    className="absolute -top-7 left-1/2 flex h-5 w-5 -translate-x-1/2 cursor-grab items-center justify-center rounded-full bg-indigo-500 text-white shadow"
                  >
                    <RotateCw className="h-3 w-3" />
                  </button>
                  <div
                    onPointerDown={(e) => startPointerAction(e, el, 'resize-se')}
                    className="absolute -bottom-1.5 -right-1.5 h-3.5 w-3.5 cursor-nwse-resize rounded-sm border border-white bg-indigo-500 shadow"
                  />
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

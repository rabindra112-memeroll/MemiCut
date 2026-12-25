/* ---- 95_v3.js ---- */
/* =====================================================================
   MEMICUT v3 — MemiCut Lite + Memi Motion
   Edition switch, Downloadable Effect/Filter Packs, CC/XML library +
   Alight Motion XML importer, CapCut-style overlay tools (Animations,
   Mask, Change BG, Object panel, Enhance), AI Thumbnail Maker, Photo
   Editor, Scene detection, Quick Styles, audio cleanup & settings.
   ===================================================================== */
"use strict";

const V3 = (() => {
  const { h } = U;
  const LITE = CONFIG.IS_LITE;
  const BRAND = CONFIG.APP_NAME;

  /* =================================================================
     PACK CATALOG (downloadable effects / filters / fonts / stickers)
     ================================================================= */
  const P = (min, max, def, step = 1, unit = '') => ({ type: 'num', min, max, def, step, unit });
  const SEL = (options, def) => ({ type: 'select', options, def });
  const COL = (def) => ({ type: 'color', def });
  const BOOL = (def) => ({ type: 'bool', def });
  const FX = (id, name, cat, kind, icon, desc, params) => ({ id, name, cat, kind, icon, desc, params });

  const NEW_FX = [
    /* ---------- Alight Motion Color & Grade ---------- */
    FX('am_lift', 'Lift', 'am', 'shader', 'palette', 'Lift black levels (Alight Motion lift)', { fill: P(0, 50, 0, 1, '%') }),
    FX('am_exposure', 'Exposure', 'am', 'shader', 'sliders', 'Exposure, gamma and offset grade', { exposure: P(-200, 200, 0, 5, '%'), gamma: P(0.2, 3, 1, 0.05, ''), offset: P(-50, 50, 0, 1, '%') }),
    FX('am_brightcont2', 'Brightness & Contrast', 'am', 'shader', 'sliders', 'Brightness and contrast', { brightness: P(-100, 100, 0, 1, '%'), contrast: P(-100, 100, 0, 1, '%') }),
    FX('am_satvib', 'Saturation & Vibrance', 'am', 'shader', 'palette', 'Saturation and vibrance', { sat: P(-100, 100, 0, 1, '%'), vib: P(-100, 100, 0, 1, '%') }),
    FX('am_channelmap', 'Channel Mixer', 'am', 'shader', 'palette', 'Channel hue/saturation remap', { hue: P(-180, 180, 0, 5, '°'), sat: P(-100, 100, 0, 1, '%'), contrast: P(-100, 100, 0, 1, '%') }),
    FX('am_highlightshadow', 'Highlight & Shadow', 'am', 'shader', 'sliders', 'Lift shadows and shape highlights', { highlights: P(-100, 100, 0, 1, '%'), shadows: P(-100, 100, 0, 1, '%'), tone: P(-100, 100, 0, 1, '%') }),
    FX('am_colortemperature', 'Colour Temperature', 'am', 'shader', 'palette', 'Warm/cool temperature and tint', { temp: P(-100, 100, 0, 1, '%'), tint: P(-100, 100, 0, 1, '%') }),
    FX('am_threshold', 'Threshold', 'am', 'shader', 'contrast', 'Brightness cutoff tint', { threshold: P(0, 100, 55, 1, '%'), amount: P(0, 100, 100, 1, '%'), color: COL('#FFFFFF') }),
    FX('am_spectralmap', 'Spectral Map', 'am', 'shader', 'palette', 'Gradient map colours by luminance', { color1: COL('#1E3A8A'), color2: COL('#FDE68A'), amount: P(0, 100, 70, 1, '%') }),
    FX('am_gradientoverlay2', 'Gradient Overlay', 'am', 'shader', 'blend', 'Two-colour gradient overlay', { color1: COL('#FFFFFF'), color2: COL('#000000'), angle: P(0, 360, 0, 5, '°'), scale: P(0.2, 3, 1, 0.05, ''), alpha: P(0, 100, 35, 1, '%'), mode: SEL(['overlay', 'screen', 'multiply'], 'overlay') }),
    FX('am_edgeglow', 'Edge Glow', 'am', 'shader', 'zap', 'Sobel edge glow', { color: COL('#FFFFFF'), amount: P(0, 100, 60, 1, '%'), width: P(0, 20, 3, 0.5, '') }),
    FX('am_longshadow2', 'Long Shadow', 'am', 'shader', 'move', 'Directional long shadow', { color: COL('#000000'), amount: P(0, 100, 60, 1, '%'), angle: P(0, 360, 45, 5, '°'), length: P(0, 200, 40, 1, 'px') }),
    FX('am_fade', 'Fade (AM)', 'am', 'transform', 'opacity', 'Fade in / out time (seconds)', { inTime: P(0, 3, 0, 0.1, 's'), outTime: P(0, 3, 0, 0.1, 's') }),
    FX('am_softglow', 'Soft Glow', 'am', 'shader', 'sparkles', 'Soft bloom glow like Alight Motion softglow', { radius: P(1, 80, 20, 1, 'px'), strength: P(0, 2, 0.65, 0.05, ''), tint: COL('#FFFFFF') }),
    FX('am_glow', 'AM Glow', 'am', 'shader', 'sparkles', 'Configurable glow with hardness', { radius: P(0, 100, 22, 1, 'px'), alpha: P(0, 100, 45, 1, '%'), color: COL('#FFFFFF'), hardness: P(0, 100, 0, 1, '%') }),

    /* ---------- Alight Motion Blur & Sharpen ---------- */
    FX('am_gaussianblur', 'Gaussian Blur', 'am', 'shader', 'eye', 'Smooth Gaussian blur', { strength: P(0, 100, 14, 1, 'px') }),
    FX('am_innerblur', 'Inner Blur', 'am', 'shader', 'eye', 'Soft inner blur', { strength: P(0, 100, 18, 1, 'px') }),
    FX('am_zoomblur3', 'Zoom Blur 3', 'am', 'shader', 'target', 'Radial zoom blur', { strength: P(0, 100, 28, 1, '%'), cx: P(0, 100, 50, 1, '%'), cy: P(0, 100, 50, 1, '%') }),
    FX('am_motionblur3', 'Motion Blur 3', 'am', 'shader', 'move', 'Directional motion blur', { angle: P(0, 360, 0, 1, '°'), length: P(0, 200, 30, 1, 'px') }),
    FX('am_motionblur', 'Motion Blur', 'am', 'shader', 'move', 'Directional motion blur', { angle: P(0, 360, 0, 1, '°'), length: P(0, 200, 26, 1, 'px') }),
    FX('am_motionblur2', 'Motion Blur 2', 'am', 'shader', 'move', 'Directional motion blur', { angle: P(0, 360, 0, 1, '°'), length: P(0, 200, 36, 1, 'px') }),
    FX('am_motionblur4', 'Motion Blur 4', 'am', 'shader', 'move', 'Directional motion blur', { angle: P(0, 360, 0, 1, '°'), length: P(0, 200, 42, 1, 'px') }),
    FX('am_dblur', 'Double Blur', 'am', 'shader', 'eye', 'Two-pass dreamy blur', { radius: P(0, 60, 10, 1, 'px'), angle: P(0, 360, 0, 1, '°') }),
    FX('am_sharpen', 'Sharpen', 'am', 'shader', 'zap', 'Unsharp mask sharpen', { amount: P(0, 100, 50, 1, '%') }),
    FX('am_streaks', 'Streaks', 'am', 'shader', 'move', 'Directional streak blur + glow (Alight Motion streaks)', { angle: P(0, 360, 0, 1, '°'), length: P(0, 300, 60, 1, 'px'), amount: P(0, 100, 60, 1, '%'), tint: COL('#FFFFFF') }),
    FX('am_rays', 'Rays', 'am', 'shader', 'sparkles', 'Radial burst rays / zoom glow (Alight Motion rays)', { amount: P(0, 100, 40, 1, '%'), cx: P(0, 100, 50, 1, '%'), cy: P(0, 100, 50, 1, '%') }),

    /* ---------- Alight Motion Warp & Distort ---------- */
    FX('am_tile', 'Tile', 'am', 'shader', 'grid', 'Mirror tile grid', { scale: P(1, 8, 2, 0.1, '') }),
    FX('am_randomdisplace', 'Random Displace', 'am', 'shader', 'grid', 'Organic random displacement', { mag: P(0, 120, 24, 1, 'px'), scatter: P(0, 100, 40, 1, '%'), speed: P(0.1, 5, 1, 0.1, '') }),
    FX('am_fractalwarp4', 'Fractal Warp 4', 'am', 'shader', 'grid', 'Fractal noise warp', { mag: P(0, 100, 20, 1, '%'), scale: P(0.5, 8, 2, 0.1, ''), speed: P(0.1, 4, 0.6, 0.1, '') }),
    FX('am_wavewarp2', 'Wave Warp 2', 'am', 'shader', 'move', 'Sine wave warp', { amp: P(0, 200, 40, 1, 'px'), freq: P(0.5, 20, 4, 0.5, ''), speed: P(0.1, 5, 0.8, 0.1, '') }),
    FX('am_turbulentdisplace3', 'Turbulent Displace', 'am', 'shader', 'grid', 'Turbulent heat-haze warp', { amount: P(0, 100, 30, 1, '%'), size: P(5, 200, 40, 1, 'px'), speed: P(0.1, 5, 0.8, 0.1, '') }),
    FX('am_circularripple', 'Circular Ripple', 'am', 'shader', 'target', 'Radial water ripple', { strength: P(0, 100, 30, 1, '%'), freq: P(1, 20, 6, 0.5, ''), speed: P(0.2, 6, 1.2, 0.1, ''), cx: P(0, 100, 50, 1, '%'), cy: P(0, 100, 50, 1, '%') }),
    FX('am_displacemaprad', 'Displace Map Radial', 'am', 'shader', 'grid', 'Radial displacement map', { amount: P(0, 100, 20, 1, '%'), dx: P(-100, 100, 20, 1, '%'), dy: P(-100, 100, 0, 1, '%') }),
    FX('am_pinchbulge2', 'Pinch / Bulge 2', 'am', 'shader', 'target', 'Bulge or pinch (negative = pinch)', { amount: P(-100, 100, 40, 1, '%'), radius: P(10, 300, 100, 5, 'px'), cx: P(0, 100, 50, 1, '%'), cy: P(0, 100, 50, 1, '%') }),
    FX('am_pinchbulge', 'Pinch / Bulge', 'am', 'shader', 'target', 'Pinch distortion', { amount: P(0, 100, 35, 1, '%'), radius: P(10, 300, 100, 5, 'px'), cx: P(0, 100, 50, 1, '%'), cy: P(0, 100, 50, 1, '%') }),
    FX('am_stretchsegment', 'Stretch Segment', 'am', 'transform', 'move', 'Vertical elastic stretch', { amount: P(0, 100, 30, 1, '%'), speed: P(0.2, 5, 0.8, 0.1, '') }),
    FX('am_wipe2', 'Wipe', 'am', 'shader', 'blend', 'Soft angle wipe reveal', { angle: P(0, 360, 0, 5, '°'), end: P(0.1, 1, 0.85, 0.05, ''), softness: P(0, 50, 6, 1, '%') }),

    /* ---------- Alight Motion Motion / Animated ---------- */
    FX('am_flicker2', 'Flicker 2', 'am', 'transform', 'zap', 'Random brightness flicker', { freq: P(1, 30, 10, 1, 'Hz'), mag: P(0, 100, 4, 0.5, '%') }),
    FX('am_blink2', 'Blink 2', 'am', 'transform', 'eye', 'Rhythmic blink', { freq: P(0.5, 10, 2, 0.1, 'Hz') }),
    FX('am_oscillate3', 'Oscillate 3', 'am', 'transform', 'move', 'Smooth orbit oscillation', { amp: P(0, 120, 16, 1, 'px'), speed: P(0.2, 5, 1, 0.1, 'Hz'), cover: BOOL(true) }),
    FX('am_magnifybg', 'Magnify Background', 'am', 'transform', 'upscale', 'Breathing magnify background', { zoom: P(0, 30, 6, 1, '%'), speed: P(0.1, 3, 0.4, 0.1, 'Hz'), cover: BOOL(true) }),
    FX('am_rgbsep', 'RGB Sep', 'am', 'transform', 'layers', 'Chromatic separation jitter', { offset: P(0, 40, 6, 0.5, 'px') }),
    FX('am_textspacing', 'Text Spacing', 'am', 'transform', 'text', 'Letter spacing helper (text layers)', { letterspacing: P(0, 100, 10, 1, '%'), linespacing: P(0.5, 3, 1, 0.05, '') }),
    FX('am_texttransform', 'Text Transform', 'am', 'transform', 'text', 'Text wave / shade effect', { amount: P(0, 100, 40, 1, '%') }),

    /* ---------- CapCut-style effects pack ---------- */
    FX('fx_cap_anime', 'Anime Glow', 'capcut', 'shader', 'sparkles', 'CapCut-style crisp anime glow & colour pop', { glow: P(0, 100, 40, 1, '%'), sat: P(0, 100, 25, 1, '%'), temp: P(-50, 50, 6, 1, '%') }),
    FX('fx_cap_fire', 'Warm Fire', 'capcut', 'shader', 'zap', 'Warm orange glow overlay', { amount: P(0, 100, 55, 1, '%'), angle: P(0, 360, 135, 5, '°') }),
    FX('fx_cap_cyber', 'Cyber Neon', 'capcut', 'shader', 'grid', 'Teal/magenta neon colour shift', { amount: P(0, 100, 55, 1, '%'), shift: P(0, 20, 5, 0.5, 'px') }),
    FX('fx_cap_vintage', 'Vintage Film', 'capcut', 'shader', 'film', 'Faded vintage film with grain and vignette', { amount: P(0, 100, 60, 1, '%'), grain: P(0, 100, 22, 1, '%') }),
    FX('fx_cap_dream', 'Dream Blur', 'capcut', 'shader', 'eye', 'Soft dreamy glow blur', { blur: P(0, 30, 6, 1, 'px'), glow: P(0, 100, 55, 1, '%') }),
    FX('fx_cap_hdr', 'Crisp HDR', 'capcut', 'shader', 'zap', 'HDR contrast, clarity and sharpen', { contrast: P(0, 100, 30, 1, '%'), sat: P(0, 100, 20, 1, '%'), sharp: P(0, 100, 45, 1, '%') }),
    FX('fx_cap_noir', 'Noir B&W', 'capcut', 'shader', 'film', 'High-contrast black & white', { contrast: P(0, 100, 45, 1, '%'), vignette: P(0, 100, 50, 1, '%') }),
    FX('fx_cap_soft', 'Soft Skin', 'capcut', 'shader', 'brush', 'Soft bright blur for portraits', { blur: P(0, 20, 4, 1, 'px'), bright: P(-30, 50, 12, 1, '%') }),
  ];
  NEW_FX.forEach(d => { if (!Cat.EFFECTS[d.id]) Cat.EFFECTS[d.id] = d; });
  /* extra catalog categories (shown in the Effects panel) */
  [['am', 'Alight Motion'], ['capcut', 'CapCut']].forEach(([id, name]) => { if (!Cat.FX_CATS.some(c => c.id === id)) Cat.FX_CATS.push({ id, name }); });

  const PHOTO_CC_CSS = { flt_cc_clear: 'saturate(1.1) contrast(1.06) brightness(1.03)', flt_cc_fresh: 'saturate(1.18) brightness(1.06) contrast(1.03)', flt_cc_film: 'sepia(0.18) contrast(1.1) brightness(0.98)', flt_cc_retro: 'sepia(0.32) saturate(0.94) contrast(1.05) hue-rotate(-6deg)', flt_cc_mono: 'grayscale(1) contrast(1.16)', flt_cc_moody: 'saturate(0.82) contrast(1.16) brightness(0.94) hue-rotate(8deg)', flt_cc_vivid: 'saturate(1.45) contrast(1.16) brightness(1.01)', flt_cc_warm: 'sepia(0.26) saturate(1.16) brightness(1.04)', flt_cc_cine: 'sepia(0.1) saturate(0.95) contrast(1.22) brightness(0.97)', flt_cc_anime: 'saturate(1.36) contrast(1.2) brightness(1.05)', flt_cc_cold: 'saturate(0.96) hue-rotate(14deg) brightness(1.02)', flt_cc_hdr: 'saturate(1.24) contrast(1.34)' };
  const CAP_FILTERS = {
    flt_cc_clear: { name: 'Clear', sat: 0.08, con: 0.06, bri: 0.02, temp: 0.02, tint: 0, sh: [0, 0, 0], hi: [0.02, 0.02, 0.02], fade: 0, bw: 0, sw: '#93C5FD' },
    flt_cc_fresh: { name: 'Fresh', sat: 0.16, con: 0.04, bri: 0.04, temp: -0.06, tint: 0.02, sh: [0, 0.02, 0.03], hi: [0.03, 0.03, 0.03], fade: 0, bw: 0, sw: '#86EFAC' },
    flt_cc_film: { name: 'Film', sat: -0.05, con: 0.1, bri: 0, temp: 0.14, tint: 0.03, sh: [0.04, 0.03, 0.02], hi: [0.03, 0.02, -0.02], fade: 0.08, bw: 0, sw: '#D6B58A' },
    flt_cc_retro: { name: 'Retro', sat: -0.18, con: 0.05, bri: 0.02, temp: 0.28, tint: 0.06, sh: [0.08, 0.05, 0.02], hi: [0.03, 0.01, -0.05], fade: 0.16, bw: 0, sw: '#C08457' },
    flt_cc_mono: { name: 'Mono', sat: 0, con: 0.14, bri: 0, temp: 0, tint: 0, sh: [0.01, 0.01, 0.01], hi: [0.02, 0.02, 0.02], fade: 0.02, bw: 1, sw: '#D4D4D8' },
    flt_cc_moody: { name: 'Moody Blue', sat: -0.1, con: 0.15, bri: -0.05, temp: -0.28, tint: -0.02, sh: [-0.03, 0.0, 0.06], hi: [0.01, 0.02, 0.04], fade: 0.03, bw: 0, sw: '#4F6B95' },
    flt_cc_vivid: { name: 'Vivid Pop', sat: 0.42, con: 0.16, bri: 0.01, temp: 0.02, tint: 0, sh: [0, 0, 0], hi: [0.02, 0.01, -0.02], fade: 0, bw: 0, sw: '#2563EB' },
    flt_cc_warm: { name: 'Golden', sat: 0.12, con: 0.08, bri: 0.02, temp: 0.38, tint: 0.06, sh: [0.03, 0.02, 0], hi: [0.07, 0.04, -0.02], fade: 0, bw: 0, sw: '#FBBF24' },
    flt_cc_cine: { name: 'Cinema', sat: -0.04, con: 0.22, bri: -0.02, temp: 0.02, tint: 0.02, sh: [-0.04, 0.05, 0.08], hi: [0.08, 0.04, -0.05], fade: 0.03, bw: 0, sw: '#1F6F78' },
    flt_cc_anime: { name: 'Anime Pop', sat: 0.28, con: 0.2, bri: 0.04, temp: -0.08, tint: 0.02, sh: [-0.02, 0.02, 0.05], hi: [0.04, 0.04, 0.05], fade: 0, bw: 0, sw: '#F472B6' },
    flt_cc_cold: { name: 'Icy Cold', sat: -0.06, con: 0.1, bri: 0.01, temp: -0.42, tint: -0.03, sh: [-0.02, 0.01, 0.05], hi: [0.0, 0.02, 0.05], fade: 0.02, bw: 0, sw: '#60A5FA' },
    flt_cc_hdr: { name: 'HDR Punch', sat: 0.2, con: 0.35, bri: 0.01, temp: 0.04, tint: 0, sh: [-0.03, 0.0, 0.03], hi: [0.05, 0.04, 0.03], fade: 0, bw: 0, sw: '#22D3EE' },
  };
  const FILTER_PACK = {};
  Object.keys(CAP_FILTERS).forEach(k => {
    if (!Cat.FILTERS[k]) { Cat.FILTERS[k] = CAP_FILTERS[k]; FILTER_PACK[k] = 'capcut_filters'; }
  });

  const PACKS = [
    { id: 'am_grade', name: 'AM Colour & Grade', icon: 'palette', cat: 'Alight Motion', lite: true, size: 18400, desc: '16 Alight Motion colour modules — Lift, Exposure, Soft Glow, Gradient Overlay, Highlight & Shadow, Spectral Map, Threshold, Edge Glow, Rays and more.', pack: 'am_grade' },
    { id: 'am_blur', name: 'AM Blur & Focus', icon: 'eye', cat: 'Alight Motion', lite: false, size: 14200, desc: 'Gaussian Blur, Inner Blur, Zoom Blur 3, Motion Blur 1–4, Double Blur, Sharpen and Streaks.', pack: 'am_blur' },
    { id: 'am_warp', name: 'AM Distort & Warp', icon: 'grid', cat: 'Alight Motion', lite: false, size: 22600, desc: 'Tile, Random Displace, Fractal Warp 4, Wave Warp 2, Turbulent Displace, Pinch/Bulge, Circular Ripple and Wipe — the effects most viral CC XMLs use.', pack: 'am_warp' },
    { id: 'am_motion', name: 'AM Motion & Animated FX', icon: 'move', cat: 'Alight Motion', lite: false, size: 12900, desc: 'Flicker 2, Blink 2, Oscillate 3, Magnify Background, RGB Sep, Text Spacing and Text Transform.', pack: 'am_motion' },
    { id: 'capcut_fx', name: 'CapCut-style Effects', icon: 'zap', cat: 'CapCut', lite: false, size: 20500, desc: 'Anime Glow, Warm Fire, Cyber Neon, Vintage Film, Dream Blur, Crisp HDR, Noir B&W and Soft Skin.', pack: 'capcut_fx' },
    { id: 'capcut_filters', name: 'CapCut-style Filters', icon: 'effects', cat: 'CapCut', lite: true, size: 9600, desc: '12 ready filters — Clear, Fresh, Film, Retro, Mono, Moody Blue, Vivid Pop, Golden, Cinema, Anime Pop, Icy Cold and HDR Punch.', pack: 'capcut_filters' },
    { id: 'fonts_extra', name: 'Creator Font Pack', icon: 'text', cat: 'Fonts', lite: true, size: 310000, desc: 'Downloads 8 creator fonts offline for text & thumbnails: Montserrat, Bebas Neue, Oswald, Teko, Bangers, Lobster, Pacifico, Archivo Black.', pack: 'fonts_extra' },
    { id: 'stickers_extra', name: 'Anime Sticker Pack', icon: 'smile', cat: 'Stickers', lite: true, size: 4800, desc: 'Adds 60 extra anime / recap style emoji stickers to the sticker picker.', pack: 'stickers_extra' },
    { id: 'cc_pack', name: 'Pre-made CC Library Pack', icon: 'layers', cat: 'CC / XML', lite: false, size: 26800, desc: 'Unlocks ready-made CC looks: White HDR, After Hours CR7, Tere Vaste, 8bit Thug, Aesthetic Spiritual and Anuraag — plus AM XML importer presets.', pack: 'cc_pack' },
  ];
  const FX_PACK = {};
  const registerPackEffects = (packId, ids) => ids.forEach(id => { FX_PACK[id] = packId; });
  registerPackEffects('am_grade', ['am_lift', 'am_exposure', 'am_brightcont2', 'am_satvib', 'am_channelmap', 'am_highlightshadow', 'am_colortemperature', 'am_threshold', 'am_spectralmap', 'am_gradientoverlay2', 'am_edgeglow', 'am_longshadow2', 'am_fade', 'am_softglow', 'am_glow', 'am_rays']);
  registerPackEffects('am_blur', ['am_gaussianblur', 'am_innerblur', 'am_zoomblur3', 'am_motionblur3', 'am_motionblur', 'am_motionblur2', 'am_motionblur4', 'am_dblur', 'am_sharpen', 'am_streaks']);
  registerPackEffects('am_warp', ['am_tile', 'am_randomdisplace', 'am_fractalwarp4', 'am_wavewarp2', 'am_turbulentdisplace3', 'am_circularripple', 'am_displacemaprad', 'am_pinchbulge2', 'am_pinchbulge', 'am_stretchsegment', 'am_wipe2']);
  registerPackEffects('am_motion', ['am_flicker2', 'am_blink2', 'am_oscillate3', 'am_magnifybg', 'am_rgbsep', 'am_textspacing', 'am_texttransform']);
  registerPackEffects('capcut_fx', ['fx_cap_anime', 'fx_cap_fire', 'fx_cap_cyber', 'fx_cap_vintage', 'fx_cap_dream', 'fx_cap_hdr', 'fx_cap_noir', 'fx_cap_soft']);

  const packById = (id) => PACKS.find(p => p.id === id) || null;
  const packOfEffect = (id) => FX_PACK[id] || null;
  const packOfFilter = (id) => FILTER_PACK[id] || null;

  function installedMap() { return KV.get('packs:installed', {}) || {}; }
  function isInstalled(id) { return !!installedMap()[id]; }
  function packUsable(id) { const p = packById(id); if (!p) return false; if (LITE && !p.lite) return false; return isInstalled(id); }
  /** effect hidden from catalog for this edition (Lite hides heavy packs instead of teasing them) */
  function packHidden(effectId) {
    const pk = packOfEffect(effectId);
    if (!pk) return false;
    const p = packById(pk); if (!p) return false;
    return LITE && !p.lite;
  }
  function effectAllowed(id) {
    const pk = packOfEffect(id);
    if (!pk) return true;
    return packUsable(pk);
  }
  function filterAllowed(id) {
    const pk = packOfFilter(id);
    if (!pk) return true;
    return packUsable(pk);
  }
  function noteRecent(kind, id) {
    try {
      const k = 'recent:' + kind; let arr = KV.get(k, []);
      if (!Array.isArray(arr)) arr = [];
      arr = [id].concat(arr.filter(x => x !== id)).slice(0, 14);
      KV.set(k, arr);
    } catch (e) { }
  }
  function recents(kind) { return KV.get('recent:' + kind, []) || []; }
  function favs(kind) { return KV.get('fav:' + kind, []) || []; }
  function isFav(kind, id) { return favs(kind).includes(id); }
  function toggleFav(kind, id) {
    let a = favs(kind);
    if (a.includes(id)) a = a.filter(x => x !== id); else a = [id].concat(a);
    KV.set('fav:' + kind, a);
    return a.includes(id);
  }
  function filterFxList(mode) {
    const list = mode === 'fav' ? favs('fx') : recents('fx');
    return list.filter(id => Cat.EFFECTS[id]);
  }
  function packPayload(p) {
    const eff = Object.keys(FX_PACK).filter(k => FX_PACK[k] === p.id);
    const flt = Object.keys(FILTER_PACK).filter(k => FILTER_PACK[k] === p.id);
    return JSON.stringify({ id: p.id, name: p.name, version: 1, effects: eff, filters: flt, fonts: p.id === 'fonts_extra' ? ['montserrat', 'bebas-neue', 'oswald', 'teko', 'bangers', 'lobster', 'pacifico', 'archivo-black'] : [], stickers: p.id === 'stickers_extra' ? 60 : 0, cc: p.id === 'cc_pack' ? true : false });
  }
  async function sha256Hex(txt) {
    try {
      if (!(crypto && crypto.subtle)) return null;
      const buf = new TextEncoder().encode(txt);
      const d = await crypto.subtle.digest('SHA-256', buf);
      return Array.from(new Uint8Array(d)).map(b => b.toString(16).padStart(2, '0')).join('');
    } catch (e) { return null; }
  }
  async function installPack(id, onProgress) {
    const p = packById(id); if (!p) throw new Error('Pack not found.');
    if (LITE && !p.lite) throw new Error('This pack is available in Memi Motion.');
    const payload = packPayload(p);
    let fetched = null;
    // Try the real file published with the repo/pages (offline falls back to embedded pack data).
    try {
      if (location.protocol.startsWith('http')) {
        const base = new URL('packs/', location.href).href;
        const res = await fetch(base + p.id + '.json', { cache: 'no-store' });
        if (res.ok) { const t = await res.text(); const j = JSON.parse(t); if (j && j.id === p.id) fetched = t; }
      }
    } catch (e) { }
    onProgress && onProgress(0.25, 'Downloading ' + p.name + '…');
    await U.sleep(120);
    const data = fetched || payload;
    onProgress && onProgress(0.7, 'Verifying pack integrity…');
    const hash = await sha256Hex(data);
    await U.sleep(120);
    await DB.put('lib', 'pack:' + p.id, { id: p.id, data, hash, size: new Blob([data]).size, at: Date.now(), version: 1, fetched: !!fetched });
    const map = installedMap(); map[p.id] = { at: Date.now(), size: Math.max(p.size || 0, new Blob([data]).size), hash: hash || '' }; KV.set('packs:installed', map);
    if (p.id === 'fonts_extra') { try { for (const f of ['montserrat', 'bebas-neue', 'oswald', 'teko', 'bangers', 'lobster', 'pacifico', 'archivo-black']) await Fonts.ensure(f).catch(() => { }); } catch (e) { } }
    onProgress && onProgress(1, 'Installed ✓');
    Diag.add('packs', 'Installed pack ' + p.id, 'bytes=' + new Blob([data]).size);
    return { id: p.id, size: new Blob([data]).size, fetched: !!fetched };
  }
  async function removePack(id) {
    const map = installedMap(); delete map[id]; KV.set('packs:installed', map);
    await DB.del('lib', 'pack:' + id);
    Diag.add('packs', 'Removed pack ' + id);
  }
  async function packStorage() {
    const map = installedMap(); let total = 0, n = 0;
    for (const k in map) { total += (map[k] && map[k].size) || 0; n++; }
    try { for (const k of await DB.keys('lib', 'font:')) { const v = await DB.get('lib', k); if (v) total += v.v ? v.v.length * 0.75 : 0; } } catch (e) { }
    return { total, count: n };
  }
  async function promptPackForEffect(effectId) {
    const pk = packOfEffect(effectId); const pack = pk ? packById(pk) : null;
    if (!pack) { UI.toast('This effect is unavailable.', { type: 'warn' }); return false; }
    if (LITE && !pack.lite) { await UI.alert('Available in Memi Motion', '“' + pack.name + '” is a heavy Alight Motion pack. MemiCut Lite keeps the app light — download Memi Motion for all AM & CapCut packs.', 'info', 'info'); return false; }
    const ok = await UI.dialog({ title: 'Download “' + pack.name + '”?', text: pack.desc + '\n\nPack size: ' + U.bytes(pack.size) + ' · Works offline after download. You can delete it anytime from Store → Downloaded.', icon: 'download', actions: [{ label: 'Not now', kind: 'secondary', value: false }, { label: 'Download pack', kind: 'primary', value: true }], cancelValue: false });
    if (!ok) return false;
    const b = Shell.busy('Downloading ' + pack.name, { progress: true });
    try { await installPack(pack.id, (f, txt) => b.set(f, txt)); b.close(); UI.toast(pack.name + ' installed — effect unlocked', { type: 'ok', ms: 2200 }); return true; }
    catch (e) { b.close(); UI.alert('Download failed', e.message || 'Could not install pack.', 'alert', 'err'); return false; }
  }
  async function promptPackForFilter(filterId) {
    const pk = packOfFilter(filterId); const pack = pk ? packById(pk) : null;
    if (!pack) return false;
    if (filterAllowed(filterId)) return true;
    if (LITE && !pack.lite) { await UI.alert('Available in Memi Motion', '“' + pack.name + '” is available in Memi Motion.', 'info', 'info'); return false; }
    const ok = await UI.dialog({ title: 'Download “' + pack.name + '”?', text: pack.desc + '\n\nPack size: ' + U.bytes(pack.size), icon: 'download', actions: [{ label: 'Not now', kind: 'secondary', value: false }, { label: 'Download pack', kind: 'primary', value: true }], cancelValue: false });
    if (!ok) return false;
    const b = Shell.busy('Downloading ' + pack.name, { progress: true });
    try { await installPack(pack.id, (f, txt) => b.set(f, txt)); b.close(); UI.toast(pack.name + ' installed', { type: 'ok' }); return true; }
    catch (e) { b.close(); UI.alert('Download failed', e.message || 'Could not install pack.', 'alert', 'err'); return false; }
  }

  /* =================================================================
     v3 CSS
     ================================================================= */
  function injectCss() {
    if (document.getElementById('v3-css')) return;
    const st = document.createElement('style'); st.id = 'v3-css';
    st.textContent = `
    .fx-search .input{min-height:40px;font-size:15px}
    .fxtile.locked{opacity:.72}.fxtile .fx-lk{position:absolute;right:6px;top:6px;font-size:9px;font-weight:700;padding:2px 5px;border-radius:6px;background:var(--primary);color:#fff;letter-spacing:.02em}
    .fxtile{position:relative}
    .pack-card{padding:14px;border:1px solid var(--border);border-radius:16px;background:var(--surface);display:flex;gap:12px;align-items:flex-start}
    .pack-card .p-ic{width:42px;height:42px;border-radius:12px;background:var(--surface-2);color:var(--secondary);display:flex;align-items:center;justify-content:center;flex:none}
    .pack-card .p-t{font-weight:700;font-size:15px}.pack-card .p-s{color:var(--muted);font-size:12px;line-height:17px;margin-top:3px}
    .pack-card .p-meta{display:flex;flex-wrap:wrap;gap:6px;margin-top:7px;align-items:center}
    .pack-card .p-act{display:flex;gap:6px;margin-top:10px;flex-wrap:wrap}
    .cc-card{padding:12px 14px;border:1px solid var(--border);border-radius:16px;background:var(--surface);display:flex;gap:12px;align-items:center}
    .cc-card .cc-art{width:56px;height:56px;border-radius:12px;flex:none;display:flex;align-items:center;justify-content:center;background:var(--surface-2);color:var(--secondary);border:1px solid var(--border)}
    .v3-hero{margin:8px 16px 4px;padding:14px 16px;border-radius:14px;background:var(--surface);border:1px solid var(--border);display:flex;gap:12px;align-items:center}
    .v3-hero .ic-wrap{width:42px;height:42px;border-radius:12px;background:var(--surface-2);color:var(--secondary);display:flex;align-items:center;justify-content:center;flex:none}
    .v3-hero h3{margin:0;font-size:16px}.v3-hero p{margin:3px 0 0;font-size:12px;line-height:17px;color:var(--muted)}
    .v3-grid2{display:grid;grid-template-columns:1fr 1fr;gap:10px;padding:8px 16px}
    .v3-swatches{display:flex;gap:8px;flex-wrap:wrap}
    .v3-swatch{width:34px;height:34px;border-radius:10px;border:2px solid transparent;box-shadow:inset 0 0 0 1px rgba(255,255,255,.18)}
    .v3-swatch.on{border-color:#fff}
    .obj-row{display:flex;align-items:center;gap:10px;padding:8px 4px;border-bottom:1px solid var(--border)}
    .obj-row .chk{width:22px;height:22px;border-radius:7px;border:1.5px solid var(--border-strong);display:flex;align-items:center;justify-content:center;flex:none;color:#fff}
    .obj-row.sel .chk{background:var(--primary);border-color:var(--primary)}
    .obj-bar{display:flex;gap:8px;flex-wrap:wrap;padding:8px 0 4px}
    .mask-canvas-wrap{position:relative;background:#05070C;border-radius:14px;overflow:hidden;margin:8px 0}
    .photo-stage{position:relative;margin:8px 16px;border-radius:16px;overflow:hidden;background:#05070C;display:flex;align-items:center;justify-content:center;min-height:220px;max-height:52vh;touch-action:none}
    .photo-stage canvas{max-width:100%;max-height:52vh;display:block}
    .photo-bar{display:flex;gap:8px;overflow-x:auto;padding:8px 16px;scrollbar-width:none}
    .photo-bar::-webkit-scrollbar{display:none}
    .photo-tools{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;padding:8px 16px}
    .photo-tool{display:flex;flex-direction:column;align-items:center;gap:4px;padding:10px 4px;border-radius:14px;background:var(--surface);border:1px solid var(--border);color:var(--text);font-size:11px;font-weight:600;min-height:66px;justify-content:center}
    .photo-tool.on{border-color:var(--primary);background:var(--primary-tint);color:var(--secondary)}
    .thumb-prev{width:100%;aspect-ratio:16/9;border-radius:14px;overflow:hidden;background:#0A101B;border:1px solid var(--border);display:flex;align-items:center;justify-content:center}
    .thumb-prev svg{width:100%;height:100%;display:block}
    .pal-swatch{width:32px;height:32px;border-radius:999px;border:2px solid transparent;flex:none}
    .pal-swatch.on{border-color:#fff;box-shadow:0 0 0 2px var(--primary)}
    .legal-p{color:var(--muted);font-size:13.5px;line-height:21px;margin:0 0 12px;white-space:pre-line}
    .toast.v3{font-size:13px}
    .v3-qa-badge{font-size:10px;padding:2px 6px;border-radius:6px;background:var(--surface-3);color:var(--muted)}
    .anim-chip{display:flex;flex-direction:column;align-items:center;gap:5px;min-width:78px;padding:10px 8px;border-radius:14px;border:1px solid var(--border);background:var(--surface);font-size:11px;font-weight:600}
    .anim-chip.on{border-color:var(--primary);background:var(--primary-tint);color:var(--secondary)}
    .step-list{display:flex;flex-direction:column;gap:6px;margin:8px 0}
    .step-row{display:flex;align-items:center;gap:10px;padding:10px 12px;border:1px solid var(--border);border-radius:12px;background:var(--surface)}
    .queue-item{display:flex;gap:10px;align-items:center;padding:12px 14px;border-bottom:1px solid var(--border)}
    @media (max-width:380px){.v3-grid2{grid-template-columns:1fr}.photo-tools{grid-template-columns:repeat(3,1fr)}}
    `;
    document.head.appendChild(st);
  }
  injectCss();
  // Safety: native .append() turns null into the text "null" — skip empty conditional children in v3 UI.
  try {
    const _nativeAppend = Element.prototype.append;
    Element.prototype.append = function (...nodes) { return _nativeAppend.apply(this, nodes.filter(n => n !== null && n !== undefined && n !== false)); };
  } catch (e) { }

  /* =================================================================
     LINKED / GROUPED ELEMENTS — transform propagation
     ================================================================= */
  let linking = false;
  const _origApplyTr = Ed.applyTr;
  Ed.applyTr = function (l, snap, vals) {
    if (linking) return _origApplyTr.call(Ed, l, snap, vals);
    const keys = Object.keys(vals);
    const before = {};
    const fake = { tr: snap.tr, kf: snap.kf };
    keys.forEach(k => { before[k] = M.prop(fake, k, snap.tl); });
    _origApplyTr.call(Ed, l, snap, vals);
    const p = Ed.p; if (!p || !l) return;
    if (!l.linkGroup && !l.group) return;
    const peers = M.all(p).filter(x => x !== l && ((l.linkGroup && x.linkGroup === l.linkGroup) || (l.group && x.group === l.group)));
    if (!peers.length) return;
    linking = true;
    try {
      peers.forEach(x => {
        const ps = Ed.trSnap(x), pv = {};
        keys.forEach(k => {
          const a = before[k], b = vals[k];
          const cur = M.prop({ tr: ps.tr, kf: ps.kf }, k, ps.tl);
          if (k === 'sx' || k === 'sy') { if (Math.abs(a) > 1e-4) pv[k] = cur * (b / a); }
          else if (k === 'op') pv[k] = U.clamp(cur + (b - a), 0, 1);
          else if (k === 'skx' || k === 'sky' || k === 'rot' || k === 'x' || k === 'y') pv[k] = cur + (b - a);
        });
        if (Object.keys(pv).length) _origApplyTr.call(Ed, x, ps, pv);
      });
    } finally { linking = false; }
  };

  /* =================================================================
     SHARED v3 UI HELPERS
     ================================================================= */
  function panelSlider(o) {
    // Live editor-undo aware slider for v3 sheets
    const s = UI.slider({
      name: o.name, min: o.min, max: o.max, step: o.step === undefined ? 1 : o.step, unit: o.unit || '', fmt: o.fmt, value: o.get(),
      onStart: () => Ed.begin(),
      onInput: (v) => { o.set(v); Ed.changed(o.changed); if (o.after) o.after(v); },
      onEnd: () => { Ed.commit(); Ed.changed(o.changed); },
    });
    return s;
  }
  function sheetHeader(title, sub) { return h('div', { style: 'margin-bottom:4px' }, h('div', { class: 't-head', text: title }), sub ? h('div', { class: 't-cap muted', style: 'margin-top:3px', text: sub }) : null); }
  function closeEditorPanel() { try { Ed.closePanel(true); } catch (e) { } }

  /* =================================================================
     LAYER ANIMATIONS (In / Out / Loop / Combo) — video, photo, overlay, text too
     ================================================================= */
  const ANIMS_IN = [
    ['an_zoom_in', 'Zoom In', 'upscale'], ['an_zoom_out', 'Zoom Out', 'fit'], ['an_slide_l', 'Slide Left', 'chevl'], ['an_slide_r', 'Slide Right', 'chevr'],
    ['an_slide_u', 'Slide Up', 'chevu'], ['an_slide_d', 'Slide Down', 'chevd'], ['an_pop', 'Pop', 'sparkles'], ['an_bounce', 'Bounce', 'up'],
    ['an_rotate', 'Rotate', 'rotate'], ['an_shake', 'Shake', 'move'], ['an_wobble', 'Wobble', 'refresh'], ['an_fade', 'Fade', 'opacity'],
    ['an_blur', 'Blur In', 'eye'], ['an_flip_x', 'Flip X', 'replace'], ['an_flip_y', 'Flip Y', 'replace'], ['an_pulse', 'Pulse', 'target'],
    ['an_elastic', 'Elastic', 'zap'], ['an_spring', 'Spring', 'up'], ['an_drop', 'Drop', 'down'], ['an_swing', 'Swing', 'rotate'], ['an_glitch', 'Glitch', 'grid'],
  ];
  const ANIMS_LOOP = [['an_loop_pulse', 'Pulse'], ['an_loop_float', 'Float'], ['an_loop_heartbeat', 'Heartbeat'], ['an_loop_wobble', 'Wobble'], ['an_loop_breathe', 'Breathe'], ['an_loop_spin', 'Slow Spin'], ['an_loop_floaty', 'Sway']];
  const ANIMS_COMBO = [['cm_smooth', 'Smooth In-Out'], ['cm_cinematic', 'Cinematic Zoom'], ['cm_punch', 'Punch'], ['cm_slide_pop', 'Slide Pop']];
  const animName = (id) => (ANIMS_IN.concat(ANIMS_LOOP.map(x => [x[0], x[1] + ' Loop']), ANIMS_COMBO).find(x => x[0] === id) || [id, 'None'])[1];

  function animChip(id, icon, label, active, fn) {
    return h('button', { class: 'anim-chip' + (active ? ' on' : ''), onclick: fn }, ic(icon, 'sm'), h('span', { text: label }));
  }
  function openAnimations() {
    const l = Ed.layer(); if (!l || !M.isVisual(l)) { UI.toast('Select a video, photo, overlay, text or shape layer first.', { type: 'warn' }); return; }
    if (!l.anim) l.anim = { in: null, out: null, loop: null, combo: null };
    let tab = 'in';
    let dur = 0.5;
    const body = h('div', { class: 'col', style: 'gap:12px' });
    const sh = UI.sheet({ title: 'Animations', body });
    const render = () => {
      body.innerHTML = '';
      const a = l.anim;
      U.append(body, [
        h('div', { class: 't-cap muted', text: 'Entry, exit, loop and combo motion for ' + (l.name || 'this layer') + '. Animations play in preview and export, separately from Effects.' }),
        UI.seg([{ value: 'in', label: 'In' }, { value: 'out', label: 'Out' }, { value: 'loop', label: 'Loop' }, { value: 'combo', label: 'Combo' }], tab, (v) => { tab = v; render(); }),
        h('div', { class: 'row', style: 'flex-wrap:wrap' },
          h('span', { class: 'badge accent' }, 'In: ' + (a.in ? animName(a.in.id) + ' · ' + a.in.dur + 's' : 'None')),
          h('span', { class: 'badge accent' }, 'Out: ' + (a.out ? animName(a.out.id) + ' · ' + a.out.dur + 's' : 'None')),
          h('span', { class: 'badge dim' }, 'Loop: ' + (a.loop ? animName(a.loop.id) : 'None')),
          h('span', { class: 'badge dim' }, 'Combo: ' + (a.combo ? animName(a.combo.id) : 'None'))),
      ]);
      if (tab === 'in' || tab === 'out') {
        const cur = (tab === 'in' ? a.in : a.out);
        const dSlider = panelSlider({ name: 'Duration', min: 0.1, max: 2.5, step: 0.05, unit: 's', get: () => cur ? cur.dur : dur, set: (v) => { dur = v; if (tab === 'in' && l.anim.in) l.anim.in.dur = v; if (tab === 'out' && l.anim.out) l.anim.out.dur = v; } });
        body.append(dSlider);
        const grid = h('div', { style: 'display:grid;grid-template-columns:repeat(auto-fill,minmax(82px,1fr));gap:8px' });
        grid.appendChild(animChip('', 'x', 'None', !cur, () => { Ed.edit(() => { if (tab === 'in') l.anim.in = null; else l.anim.out = null; }); render(); }));
        ANIMS_IN.forEach(([id, name, icon]) => grid.appendChild(animChip(id, icon, name, cur && cur.id === id, () => {
          Ed.edit(() => { if (tab === 'in') l.anim.in = { id, dur: l.anim.in ? l.anim.in.dur : dur }; else l.anim.out = { id, dur: l.anim.out ? l.anim.out.dur : dur }; });
          if (Ed.isMotion() && l.anim.in && l.anim.out && sh && !KV.get('animTip')) { KV.set('animTip', 1); }
          render();
        })));
        body.appendChild(grid);
        body.appendChild(h('button', { class: 'btn secondary block', onclick: () => { const t = Math.max(0, l.start); Ed.seek(t + 0.02); if (Player && Player.play) { try { Player.play(); } catch (e) { } } } }, ic('play', 'sm'), 'Preview this animation'));
      } else if (tab === 'loop') {
        const grid = h('div', { style: 'display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:8px' });
        grid.appendChild(animChip('', 'x', 'None', !a.loop, () => { Ed.edit(() => { l.anim.loop = null; }); render(); }));
        ANIMS_LOOP.forEach(([id, name]) => grid.appendChild(animChip(id, 'refresh', name, a.loop && a.loop.id === id, () => { Ed.edit(() => { l.anim.loop = { id }; }); render(); })));
        body.append(h('div', { class: 't-cap muted', text: 'Loop animations repeat for the whole layer duration.' }), grid);
      } else {
        const grid = h('div', { style: 'display:grid;grid-template-columns:repeat(2,1fr);gap:8px' });
        grid.appendChild(animChip('', 'x', 'None', !a.combo, () => { Ed.edit(() => { l.anim.combo = null; }); render(); }));
        ANIMS_COMBO.forEach(([id, name]) => grid.appendChild(animChip(id, 'sparkles', name, a.combo && a.combo.id === id, () => { Ed.edit(() => { l.anim.combo = { id }; }); render(); })));
        body.append(h('div', { class: 't-cap muted', text: 'Combos combine entry + exit motion with zoom or pop for a complete animated feel.' }), grid);
      }
    };
    render();
  }

  /* =================================================================
     MASK (linear, mirror, rect, ellipse, triangle, star, heart, split)
     ================================================================= */
  const MASK_SHAPES = [['linear', 'Linear', 'chevr'], ['mirror', 'Mirror', 'replace'], ['rect', 'Rect', 'square'], ['round', 'Round', 'ratio'], ['ellipse', 'Ellipse', 'target'], ['triangle', 'Triangle', 'shapes'], ['star', 'Star', 'star'], ['heart', 'Heart', 'star'], ['split', 'Split', 'split']];
  function openMask() {
    const l = Ed.layer(); if (!l || !M.isVisual(l)) { UI.toast('Select a visual layer first.', { type: 'warn' }); return; }
    if (!l.mask) l.mask = { on: false, shape: 'rect', x: 0.5, y: 0.5, w: 0.7, h: 0.7, rot: 0, feather: 0.08, invert: false, round: 0.2, expand: 0, blur: 0, kf: {} };
    const mk = l.mask; if (!mk.kf) mk.kf = {};
    let sel = null;
    const body = h('div', { class: 'col', style: 'gap:10px' });
    const sh = UI.sheet({ title: 'Mask', body, onClose: () => { sel = null; } });
    function mget(key) { const a = mk.kf[key]; return a && a.length ? M.kfVal(a, Ed.tl(l)) : (mk[key] === undefined ? 0 : mk[key]); }
    function mset(key, v) { const tl = Ed.tl(l); if (mk.kf[key] && mk.kf[key].length) M.upsertKf(mk.kf[key], tl, v, Ed.kfTol()); else mk[key] = v; }
    function mkKf(slider, key) {
      const btn = h('button', { class: 'kfbtn', 'aria-label': 'Keyframe ' + key, onclick: () => {
        mk.kf[key] = mk.kf[key] || [];
        const tl = Ed.tl(l), i = M.kfIndexAt(mk.kf[key], tl, Ed.kfTol());
        if (i >= 0) { mk.kf[key].splice(i, 1); if (!mk.kf[key].length) { mk[key] = mget(key); delete mk.kf[key]; } } else M.upsertKf(mk.kf[key], tl, mget(key), Ed.kfTol());
        btn.className = 'kfbtn ' + ((mk.kf[key] || []).length ? 'has' : ''); Ed.changed(); refresh();
      } }, ic('diamond', 'xs'));
      const st = () => { const a = mk.kf[key]; if (!a || !a.length) return 'none'; return M.kfIndexAt(a, Ed.tl(l), Ed.kfTol()) >= 0 ? 'on' : 'has'; };
      const wrap = h('div', { class: 'row', style: 'gap:4px;align-items:center' }, slider, btn);
      btn.className = 'kfbtn ' + st(); btn._key = key;
      return wrap;
    }
    let refresh = () => { };
    function render() {
      body.innerHTML = '';
      const shapeGrid = h('div', { style: 'display:grid;grid-template-columns:repeat(5,1fr);gap:6px' });
      MASK_SHAPES.forEach(([id, name, icon]) => shapeGrid.appendChild(h('button', { class: 'anim-chip' + (mk.shape === id ? ' on' : ''), style: 'min-width:0;padding:8px 2px', onclick: () => { Ed.edit(() => { mk.shape = id; mk.on = true; }); refresh(); } }, ic(icon, 'sm'), h('span', { text: name }))));
      body.append(h('div', { class: 'row' }, h('div', { class: 'grow t-head', text: 'Shape mask' }), UI.switch(!!mk.on, (v) => { Ed.edit(() => { mk.on = v; }); }, 'Mask on')));
      body.appendChild(shapeGrid);
      const sl = (name, key, min, max, step, unit, fmt) => mkKf(UI.slider({ name, min, max, step, unit: unit || '', fmt, value: mget(key), onStart: () => Ed.begin(), onInput: (v) => { mset(key, v); Ed.changed(); }, onEnd: () => { Ed.commit(); Ed.changed(); } }), key);
      body.append(
        sl('Position X', 'x', 0, 1, 0.005, '', (v) => Math.round(v * 100) + '%'),
        sl('Position Y', 'y', 0, 1, 0.005, '', (v) => Math.round(v * 100) + '%'),
        sl('Width', 'w', 0.02, 1.5, 0.01, '', (v) => Math.round(v * 100) + '%'),
        sl('Height', 'h', 0.02, 1.5, 0.01, '', (v) => Math.round(v * 100) + '%'),
        sl('Rotation', 'rot', -180, 180, 1, '°'),
        sl('Feather', 'feather', 0, 0.5, 0.005, '', (v) => Math.round(v * 200) + '%'),
        sl('Expand', 'expand', -0.5, 0.5, 0.01, '', (v) => Math.round(v * 100) + '%'),
      );
      if (mk.shape === 'rect' || mk.shape === 'round') body.appendChild(sl('Roundness', 'round', 0, 0.9, 0.02, '', (v) => Math.round(v * 100) + '%'));
      body.append(
        h('div', { class: 'row', style: 'justify-content:space-between;min-height:44px' }, h('span', { text: 'Invert mask' }), UI.switch(!!mk.invert, (v) => { Ed.edit(() => { mk.invert = v; }); }, 'Invert mask')),
        h('div', { class: 't-cap muted', text: 'Feather softens the edge. Keyframes use the playhead time — move the playhead and tap the diamond to animate the mask.' }),
        h('div', { class: 'row' },
          h('button', { class: 'btn secondary sm', onclick: () => { Ed.edit(() => { Object.assign(mk, { on: false, x: 0.5, y: 0.5, w: 0.7, h: 0.7, rot: 0, feather: 0.08, invert: false, expand: 0, round: 0.2, kf: {} }); }); refresh(); } }, ic('refresh', 'sm'), 'Reset mask'),
          h('button', { class: 'btn ghost sm', onclick: () => { if (!Ed.isPro()) { UI.toast('Keyframes need Pro mode', { type: 'warn' }); return; } const ks = Object.keys(mk.kf).filter(k => mk.kf[k] && mk.kf[k].length); UI.toast(ks.length ? 'Mask animated on: ' + ks.join(', ') : 'No mask keyframes yet', { ms: 1800 }); } }, ic('diamond', 'sm'), 'Mask keys')),
      );
      refresh = () => { render(); };
      body.querySelectorAll('.kfbtn').forEach(b => { const key = b._key; if (!key) return; const a = mk.kf[key]; b.className = 'kfbtn ' + ((a && a.length) ? (M.kfIndexAt(a, Ed.tl(l), Ed.kfTol()) >= 0 ? 'on' : 'has') : 'none'); });
    }
    render();
  }

  /* =================================================================
     CHANGE BG (for cutout / chroma-key / BG-removed layers)
     ================================================================= */
  function openChangeBg() {
    const l = Ed.layer(); if (!l || !M.isVisual(l)) { UI.toast('Select a video or photo layer first.', { type: 'warn' }); return; }
    if (!l.changeBg) l.changeBg = { type: 'none', color: '#FFFFFF', blur: 18, media: null };
    const cb = l.changeBg;
    const body = h('div', { class: 'col', style: 'gap:12px' });
    const sh = UI.sheet({ title: 'Change BG', body });
    function render() {
      body.innerHTML = '';
      body.append(
        h('div', { class: 't-cap muted', text: LITE ? 'Works best with a cutout: apply Chroma Key (green screen) or Mask with invert. Change BG draws a new background behind this layer.' : 'Works best with a cutout: apply Chroma Key (green screen), BG Remove (photo), or Mask with invert. Change BG draws a new background behind this layer.' }),
        UI.chips([{ value: 'none', label: 'Off' }, { value: 'color', label: 'Colour' }, { value: 'blur', label: 'Blur' }, { value: 'image', label: 'Photo' }], cb.type, async (v) => {
          if (v === 'image' && !cb.media) {
            const fs = await U.pickFiles('image/*', false); if (!fs.length) { render(); return; }
            try { const m = await Media.importFile(fs[0], { kind: 'image' }); cb.media = m.hash; } catch (e) { UI.toast(e.message, { type: 'err' }); }
          }
          Ed.edit(() => { cb.type = v; }); Ed.changed(); render();
        }, { style: 'padding:2px 0' }),
        cb.type === 'color' ? UI.colorRow(cb.color || '#FFFFFF', (v) => { Ed.edit(() => { cb.color = v; }); Ed.changed(); }, Cat.BG_SWATCHES) : null,
        cb.type === 'blur' ? panelSlider({ name: 'Background blur', min: 2, max: 60, value: cb.blur || 18, unit: 'px', get: () => cb.blur || 18, set: (v) => { cb.blur = v; } }) : null,
        cb.type === 'image' ? h('div', { class: 'row' }, h('button', { class: 'btn secondary sm', onclick: async () => { const fs = await U.pickFiles('image/*', false); if (!fs.length) return; try { const m = await Media.importFile(fs[0], { kind: 'image' }); Ed.edit(() => { cb.type = 'image'; cb.media = m.hash; }); Ed.changed(); render(); } catch (e) { UI.toast(e.message, { type: 'err' }); } } }, ic('image', 'sm'), 'Choose background'), cb.media ? h('span', { class: 'badge ok' }, 'Photo set') : null) : null,
        h('div', { class: 'row' }, h('button', { class: 'btn secondary sm', onclick: async () => {
          const l2 = Ed.layer(); if (!l2) return;
          if (l2.type === 'image' && l2.media) {
            if (LITE) { UI.toast('Photo BG Remove is in Memi Motion — MemiCut Lite skips the AI model. Chroma Key works on video.', { ms: 3000 }); return; }
            Nav.go('bgremove', { hash: l2.media, layerId: l2.id }); sh.close();
          }
          else if (l2.type === 'video') { Ed.closePanel(true); try { Ed.P.effects('key'); } catch (e) { } UI.toast('Add Chroma Key on a green-screen video, then return to Change BG.', { ms: 3000 }); sh.close(); }
          else UI.toast('BG Remove works on photo layers.', { ms: 1800 });
        } }, ic('wand', 'sm'), LITE ? 'Chroma Key (video)' : 'Remove BG / Chroma Key'), h('button', { class: 'btn ghost sm', onclick: () => { Ed.edit(() => { l.changeBg = { type: 'none', color: '#FFFFFF', blur: 18, media: null }; }); Ed.changed(); render(); } }, ic('refresh', 'sm'), 'Reset')));
      sh._sync && sh._sync();
    }
    render();
  }

  /* =================================================================
     ENHANCE / RETOUCH / VIDEO QUALITY (offline CapCut-style)
     ================================================================= */
  const ENHANCE_PRESETS = [
    { id: 'auto', name: 'Auto Enhance', color: { bri: 0.03, con: 0.08, sat: 0.1, exp: 0.02, vib: 0.12, sharp: 0.18, temp: 0, tint: 0 } },
    { id: 'crisp', name: 'Crisp HD', color: { bri: 0.01, con: 0.18, sat: 0.08, exp: 0, vib: 0.1, sharp: 0.42, temp: 0, tint: 0 } },
    { id: 'portrait', name: 'Soft Portrait', color: { bri: 0.05, con: 0.05, sat: 0.06, exp: 0.04, vib: 0.06, sharp: 0.08, temp: 0.08, tint: 0.03 } },
    { id: 'anime', name: 'Anime Clear', color: { bri: 0.02, con: 0.14, sat: 0.28, exp: 0.02, vib: 0.18, sharp: 0.3, temp: -0.05, tint: 0 } },
    { id: 'hdr', name: 'HDR Punch', color: { bri: 0, con: 0.3, sat: 0.16, exp: 0, vib: 0.14, sharp: 0.35, temp: 0.04, tint: 0 } },
    { id: 'night', name: 'Night Bright', color: { bri: 0.08, con: 0.08, sat: 0.06, exp: 0.28, vib: 0.08, sharp: 0.2, temp: -0.04, tint: 0 } },
    { id: 'bw', name: 'Classic B&W', color: { bri: 0.02, con: 0.22, sat: -1, exp: 0, vib: 0, sharp: 0.25, temp: 0, tint: 0 } },
  ];
  function openEnhance() {
    const l = Ed.layer(); if (!l || !M.isVisual(l)) { UI.toast('Select a video or photo layer first.', { type: 'warn' }); return; }
    const body = h('div', { class: 'col', style: 'gap:12px' });
    const sh = UI.sheet({ title: 'Enhance & Quality', body });
    let sliders = [];
    const render = () => {
      body.innerHTML = ''; sliders = [];
      body.append(
        h('div', { class: 't-cap muted', text: LITE ? 'Offline colour, clarity and video quality presets. Everything renders in preview and export.' : 'Offline Retouch, Video quality and AI UHD-style presets. No paid cloud AI — everything renders in preview and export.' }),
        h('div', { style: 'display:grid;grid-template-columns:repeat(2,1fr);gap:8px' }, ENHANCE_PRESETS.map(p => h('button', { class: 'btn secondary sm', onclick: () => { Ed.edit(() => { Object.assign(l.color, p.color); }); render(); UI.toast(p.name + ' applied', { type: 'ok', ms: 1400 }); } }, p.name))),
        h('div', { class: 't-cap muted', text: (l.type === 'video' ? 'Video quality' : 'Photo quality') + ' controls' }));
      const addS = (key, name, min, max, scale = 100, unit = '%') => {
        const s = panelSlider({ name, min, max, step: 1, unit, get: () => Math.round((l.color[key] || 0) * scale), set: (v) => { l.color[key] = v / scale; } });
        sliders.push({ key, s }); body.appendChild(s);
      };
      addS('bri', 'Brightness', -100, 100); addS('con', 'Contrast', -100, 100); addS('sat', 'Saturation', -100, 100);
      addS('exp', 'Exposure', -100, 100); addS('vib', 'Vibrance', -100, 100); addS('temp', 'Warmth', -100, 100);
      addS('sharp', 'Sharpen / Clarity', 0, 100);
      body.append(
        h('div', { class: 'row' },
          h('button', { class: 'btn secondary sm', onclick: () => { Ed.edit(() => { ['bri', 'con', 'sat', 'exp', 'vib', 'temp', 'sharp', 'tint'].forEach(k => { l.color[k] = 0; }); }); sliders.forEach(x => x.s.set(0)); } }, ic('refresh', 'sm'), 'Reset'),
          l.type === 'image' ? (LITE ? h('span', { class: 'badge dim' }, 'AI Upscale in Memi Motion') : h('button', { class: 'btn primary sm', onclick: () => { sh.close(); Nav.go('upscale', { hash: l.media, layerId: l.id }); } }, ic('upscale', 'sm'), 'AI UHD Upscale (x2/x4)')) : h('span', { class: 'badge dim' }, 'Video: sharpen + enhance'),
          h('button', { class: 'btn ghost sm', onclick: () => { sh.close(); try { Ed.P.effects(); } catch (e) { } } }, ic('effects', 'sm'), 'Open Effects')));
    };
    render();
  }

  /* =================================================================
     AUDIO CLEANUP — noise reduce, auto level, silence detect
     ================================================================= */
  function openAudioCleanup() {
    const l = Ed.layer(); if (!l || (l.type !== 'audio' && l.type !== 'video') || !l.media) { UI.toast('Select an audio or video clip first.', { type: 'warn' }); return; }
    let reduce = 60, autoLevel = true, lowCut = true, silences = null;
    const body = h('div', { class: 'col', style: 'gap:12px' });
    const sh = UI.sheet({ title: 'Audio Cleanup', body });
    const render = () => {
      body.innerHTML = '';
      body.append(
        h('div', { class: 't-cap muted', text: 'Clean background noise and level volume offline. Applied audio is saved as a new copy; the original file stays untouched.' }),
        panelSlider({ name: 'Noise reduction', min: 0, max: 100, unit: '%', get: () => reduce, set: (v) => { reduce = v; } }),
        h('div', { class: 'row', style: 'justify-content:space-between;min-height:44px' }, h('span', { text: 'Auto volume level' }), UI.switch(autoLevel, (v) => { autoLevel = v; }, 'Auto level')),
        h('div', { class: 'row', style: 'justify-content:space-between;min-height:44px' }, h('span', { text: 'Cut low rumble (80 Hz high-pass)' }), UI.switch(lowCut, (v) => { lowCut = v; }, 'Low cut')),
        h('button', { class: 'btn primary block', onclick: applyCleanup }, ic('brush', 'sm'), 'Apply cleanup'),
        h('button', { class: 'btn secondary block', onclick: detectSilence }, ic('search', 'sm'), 'Detect silent parts'),
        silences ? h('div', { class: 'card', style: 'padding:12px;font-size:13px' },
          silences.length ? [
            h('div', { class: 't-head', text: silences.length + ' silent part' + (silences.length > 1 ? 's' : '') + ' found' }),
            ...silences.slice(0, 8).map(s => h('div', { class: 'li-s', text: U.dur(s[0]) + ' – ' + U.dur(s[1]) + '  (' + (s[1] - s[0]).toFixed(1) + 's)' })),
            h('div', { class: 'row', style: 'margin-top:8px;flex-wrap:wrap' },
              h('button', { class: 'btn secondary sm', onclick: () => { Ed.edit(() => { l.srcIn = silences[0][1]; l.srcDur = Math.max(0.2, l.srcIn + l.srcDur - silences[0][1]); M.syncDur(l); }); UI.toast('Leading silence trimmed', { type: 'ok' }); } }, 'Trim start'),
              h('button', { class: 'btn secondary sm', onclick: () => { Ed.edit(() => { const last = silences[silences.length - 1]; l.srcDur = Math.max(0.2, last[0] - l.srcIn); M.syncDur(l); }); UI.toast('Trailing silence trimmed', { type: 'ok' }); } }, 'Trim end'),
              h('button', { class: 'btn ghost sm', onclick: () => { silences.forEach((s, i) => Ed.p.markers.push({ t: s[0], label: 'Silence ' + (i + 1), color: '#34D399' })); Ed.changed({ structure: true }); UI.toast('Markers added', { type: 'ok' }); } }, 'Add markers')),
          ] : h('div', { class: 'muted', text: 'No long silent parts found — the audio is already continuous.' })) : null,
      );
    };
    async function decode(rate) {
      const blob = await Media.blob(l.media); if (!blob) throw new Error('Audio file is missing.');
      const ctx = new OfflineAudioContext(2, 2, rate);
      return await ctx.decodeAudioData(await blob.arrayBuffer());
    }
    async function detectSilence() {
      const bz = Shell.busy('Scanning for silence…', { progress: true });
      try {
        const buf = await decode(8000); bz.set(1);
        const d = buf.getChannelData(0), sr = buf.sampleRate, win = Math.round(sr * 0.05);
        const rms = []; let peak = 0.0001;
        for (let i = 0; i < d.length; i += win) { let s = 0, n = 0; for (let j = i; j < Math.min(d.length, i + win); j += 2) { s += d[j] * d[j]; n++; } const r = Math.sqrt(s / Math.max(1, n)); rms.push(r); if (r > peak) peak = r; }
        const thr = Math.max(0.002, peak * 0.035);
        const out = []; let st = -1;
        rms.forEach((r, i) => { if (r < thr) { if (st < 0) st = i; } else if (st >= 0) { if ((i - st) * 0.05 >= 0.45) out.push([st * 0.05, i * 0.05]); st = -1; } });
        if (st >= 0 && (rms.length - st) * 0.05 >= 0.45) out.push([st * 0.05, rms.length * 0.05]);
        silences = out; bz.close(); render();
      } catch (e) { bz.close(); UI.alert('Silence detect failed', e.message || 'Could not read audio.', 'alert', 'err'); }
    }
    async function applyCleanup() {
      const bz = Shell.busy('Cleaning audio…', { progress: true, text: 'Decoding audio…' });
      try {
        const buf = await decode(44100);
        bz.set(0.25, 'Reducing noise…');
        const chs = []; for (let c = 0; c < buf.numberOfChannels; c++) chs.push(buf.getChannelData(c));
        const sr = buf.sampleRate, n = buf.length;
        // estimate noise floor from quietest 10% windows (50 ms)
        const win = Math.round(sr * 0.05), rms = [];
        for (let i = 0; i + win <= n; i += win) { let s = 0; for (let j = i; j < i + win; j += 4) s += chs[0][j] * chs[0][j]; rms.push(Math.sqrt(s / (win / 4))); }
        rms.sort((a, b) => a - b);
        const floor = rms.length ? rms[Math.floor(rms.length * 0.1)] : 0.001;
        const thr = Math.max(0.0006, floor * (0.7 + reduce / 40));
        const att = reduce / 100;
        // high-pass 80 Hz one-pole + gentle noise gate
        const alpha = 1 - Math.exp(-2 * Math.PI * 80 / sr);
        for (const data of chs) {
          let lp = 0, env = 0;
          const envA = Math.exp(-1 / (sr * 0.03));
          for (let i = 0; i < n; i++) {
            const x = data[i];
            if (lowCut) { lp += alpha * (x - lp); data[i] = x - lp; }
            const v = data[i]; env = Math.max(Math.abs(v), env * envA);
            if (att > 0.01 && env < thr) { const g = 1 - att * Math.min(1, (thr - env) / Math.max(1e-5, thr)); data[i] = v * Math.max(0.05, g); }
          }
        }
        let peak = 0; for (const data of chs) for (let i = 0; i < n; i += 4) peak = Math.max(peak, Math.abs(data[i]));
        if (autoLevel && peak > 1e-4) { const g = Math.min(4, 0.92 / peak); for (const data of chs) for (let i = 0; i < n; i++) data[i] *= g; }
        bz.set(0.7, 'Saving cleaned audio…');
        // WAV 16-bit size for long audio can be large; cap by using 16-bit mono if > 180s (fine for voice/background)
        const blob = Codec.wav(chs, sr);
        const nm = 'clean-audio-' + Date.now() + '.wav';
        const meta = await Media.importFile(new File([blob], nm, { type: 'audio/wav' }), { kind: 'audio' });
        bz.close(); sh.close();
        if (l.type === 'video') {
          Ed.edit(() => {
            const al = M.newLayer(Ed.p, 'audio', { media: meta.hash, srcDur: Math.min(meta.dur, l.srcDur || meta.dur), start: l.start, name: 'Clean audio' });
            al.srcIn = l.srcIn || 0; al.dur = l.dur; l.muted = true;
            Ed.p.layers.push(al);
          }, { structure: true });
          UI.toast('Clean audio added as a separate track — video audio muted', { type: 'ok', ms: 2600 });
        } else {
          Ed.edit(() => { l.media = meta.hash; l.srcDur = Math.min(meta.dur, l.srcDur || meta.dur); M.syncDur(l); l.name = 'Clean audio'; }, { structure: true });
          UI.toast('Audio cleaned & levelled', { type: 'ok' });
        }
        Diag.add('audio', 'Audio cleanup applied', 'reduce=' + reduce + ' auto=' + autoLevel);
      } catch (e) { bz.close(); UI.alert('Cleanup failed', e.message || 'Could not clean this audio.', 'alert', 'err'); }
    }
    render();
  }

  /* =================================================================
     UNLINK AUDIO FROM VIDEO (CapCut-style)
     ================================================================= */
  async function unlinkAudio(l) {
    if (!l || l.type !== 'video' || !l.media) return;
    if (l.muted) { Ed.edit(() => { l.muted = false; }, { toolbar: true }); UI.toast('Audio linked back to video', { type: 'ok' }); return; }
    const meta = Media.cached(l.media);
    if (meta && meta.hasAudio === false) { UI.toast('This clip has no audio to unlink.', { type: 'warn' }); return; }
    const b = Shell.busy('Unlinking audio…', { progress: true, text: 'Extracting audio track…' });
    try {
      const blob = await Media.blob(l.media);
      if (!blob) throw new Error('Media file missing.');
      const buf = await Codec.decodeAudio(blob);
      b.set(0.45, 'Preparing audio track…');
      const sr = buf.sampleRate, s0 = Math.max(0, l.srcIn), s1 = Math.min(buf.duration, l.srcIn + l.srcDur);
      const n0 = Math.floor(s0 * sr), n1 = Math.floor(s1 * sr), len = Math.max(1, n1 - n0);
      const chsOut = [];
      for (let c = 0; c < Math.min(2, buf.numberOfChannels); c++) chsOut.push(buf.getChannelData(c).slice(n0, n0 + len));
      if (!chsOut.length) throw new Error('No audio data.');
      const wav = Codec.wav(chsOut, sr);
      const m = await Media.importFile(new File([wav], 'unlinked-audio.wav', { type: 'audio/wav' }), { kind: 'audio' });
      b.set(0.85, 'Adding audio track…');
      Ed.edit(() => {
        const al = M.newLayer(Ed.p, 'audio', { media: m.hash, srcDur: m.dur, start: l.start, name: 'Unlinked audio' });
        al.srcIn = 0; al.dur = l.dur; al.curve = l.curve ? U.clone(l.curve) : null;
        if (l.curve) { al.srcDur = l.srcDur; M.syncDur(al); }
        Ed.p.layers.push(al);
        l.muted = true;
        E_addLinkFalse(l);
      }, { structure: true, toolbar: true });
      b.close();
      UI.toast('Audio unlinked to its own track', { type: 'ok' });
    } catch (e) { b.close(); UI.alert('Unlink failed', 'Could not extract audio. ' + (e.message || ''), 'alert', 'err'); }
  }
  function E_addLinkFalse(l) { l.audioUnlinked = true; }

  /* =================================================================
     TEXT BEHIND SUBJECT (uses cutout / BG-removed layer)
     ================================================================= */
  async function textBehind() {
    const l = Ed.layer(); if (!l || (l.type !== 'text' && l.type !== 'caption')) { UI.toast('Select a text layer first.', { type: 'warn' }); return; }
    const p = Ed.p;
    const idx = p.layers.indexOf(l);
    const above = p.layers.slice(idx + 1);
    const cut = above.find(x => M.isVisual(x) && x.type !== 'text' && x.type !== 'caption' && (x.cutout || (x.fx || []).some(f => f.id === 'fx_chroma_key')));
    if (cut) { UI.toast('Text is already behind the cutout layer above it ✓', { type: 'ok', ms: 2000 }); return; }
    const choice = await UI.dialog({ title: 'Text behind subject', text: 'Create a cutout subject layer from a photo (offline BG Remover) and place it above this text, so the text sits behind the subject. For green-screen video, add Chroma Key to the clip above the text.', icon: 'layers', actions: [{ label: 'Cancel', kind: 'secondary', value: 'cancel' }, { label: 'Green-screen tip', kind: 'secondary', value: 'tip' }, { label: 'Choose photo', kind: 'primary', value: 'photo' }], cancelValue: 'cancel' });
    if (choice === 'tip') { UI.alert('Text behind a green-screen clip', '1) Add the subject clip as an Overlay above your text.\n2) Select the clip → Effects → Key & Mask → Chroma Key.\n3) Pick green and adjust tolerance/spill. The text now shows behind the subject.', 'info', 'info'); return; }
    if (choice !== 'photo') return;
    const fs = await U.pickFiles('image/*', false); if (!fs.length) return;
    const b = Shell.busy('Removing background…', { progress: true, text: 'Loading AI model…' });
    try {
      const meta = await Media.importFile(fs[0], { kind: 'image' });
      const bmp = await Media.bitmap(meta.hash);
      const src = Tools.fitCanvas(bmp, 1280);
      const mask = await Tools.removeBg(src, (s) => b.set(0.3, s === 'run' ? 'Finding subject…' : s === 'model' ? 'Preparing model…' : 'Working…'));
      const cutC = U.canvas(src.width, src.height), cx = cutC.getContext('2d');
      cx.drawImage(src, 0, 0);
      cx.globalCompositeOperation = 'destination-in'; cx.drawImage(mask, 0, 0, cutC.width, cutC.height); cx.globalCompositeOperation = 'source-over';
      const cm = await Tools.toMedia(cutC, 'cutout-subject.png');
      b.close();
      await Ed.edit(() => {
        const nl = M.newLayer(p, 'image', { media: cm.hash, start: l.start, dur: l.dur, name: 'Subject cutout (above text)' });
        nl.fit = 'fill'; nl.cutout = true; nl.tr.x = p.width / 2; nl.tr.y = p.height / 2; nl.tr.sx = 1; nl.tr.sy = 1;
        const li = p.layers.indexOf(l);
        p.layers.splice(li + 1, 0, nl);
      }, { structure: true });
      UI.toast('Subject cutout placed above text — text is behind it ✓', { type: 'ok', ms: 2600 });
    } catch (e) { b.close(); UI.alert('Cutout failed', e.message || 'Could not remove the background.', 'alert', 'err'); }
  }

  /* =================================================================
     OBJECT TOOL (InShot-style All / Main layer selection + actions)
     ================================================================= */
  function hitLayerAt(px, py) {
    const p = Ed.p, t = Player.time();
    const stack = p.main.concat(p.layers.filter(x => x.type !== 'audio'));
    for (let i = stack.length - 1; i >= 0; i--) {
      const l = stack[i]; if (l.hidden) continue;
      if (!(t >= l.start - 1e-6 && (t < l.start + l.dur || (t >= M.duration(p) - 1e-3 && l.start + l.dur >= M.duration(p) - 1e-3)))) continue;
      const tl = U.clamp(t - l.start, 0, l.dur);
      let s; try { s = Ed.layerSize(l); } catch (e) { continue; }
      const x = M.prop(l, 'x', tl), y = M.prop(l, 'y', tl), sx = M.prop(l, 'sx', tl) || 1e-4, sy = M.prop(l, 'sy', tl) || 1e-4, r = -M.prop(l, 'rot', tl) * Math.PI / 180;
      const dx = px - x, dy = py - y, lx = (dx * Math.cos(r) - dy * Math.sin(r)) / sx, ly = (dx * Math.sin(r) + dy * Math.cos(r)) / sy;
      if (lx >= -l.tr.ax * s.w && lx <= (1 - l.tr.ax) * s.w && ly >= -l.tr.ay * s.h && ly <= (1 - l.tr.ay) * s.h) return l;
    }
    return null;
  }
  function objLabel(l) { return (M.TYPE_NAMES[l.type] || 'Layer') + ' · ' + (l.type === 'text' || l.type === 'caption' ? String(l.text && l.text.str || '').slice(0, 18) : (l.name || '')); }

  function openObjectPanel(preSel) {
    const p = Ed.p; if (!p) return;
    let mainOnly = false, pickMode = false;
    const selected = new Set(preSel && preSel.length ? preSel : (Ed.sel ? [Ed.sel] : []));
    const syncSel = () => { const first = Array.from(selected)[0] || null; if (first) { Ed.sel = first; Ed.timeline && Ed.timeline.render(); Ed.renderToolbar(); Ed.updateOverlay(); } };
    let sh = null;
    function selectedLayers() { return M.all(p).filter(l => selected.has(l.id)); }
    async function act(kind) {
      const ls = selectedLayers(); if (!ls.length) { UI.toast('Select at least one object first.', { type: 'warn' }); return; }
      const ids = ls.map(l => l.id);
      if (kind === 'front') {
        Ed.edit(() => {
          const nonMain = ls.filter(l => !p.main.includes(l)), mains = ls.filter(l => p.main.includes(l));
          if (nonMain.length) { p.layers = p.layers.filter(l => !nonMain.includes(l)).concat(nonMain); }
          if (mains.length) { p.main = p.main.filter(l => !mains.includes(l)).concat(mains); }
        }, { structure: true });
        UI.toast('Moved to front', { type: 'ok', ms: 1200 });
      } else if (kind === 'movehere') {
        const t = Player.time();
        Ed.edit(() => { ls.forEach(l => { if (!p.main.includes(l)) { l.start = M.frame(p, t); } }); }, { structure: true });
        UI.toast('Moved to playhead', { type: 'ok', ms: 1200 });
      } else if (kind === 'copy') {
        KV.set('objClip', ls.map(l => U.clone(l))); UI.toast(ls.length + ' object(s) copied', { type: 'ok', ms: 1400 });
      } else if (kind === 'paste' || kind === 'duplicate') {
        const src = kind === 'paste' ? (KV.get('objClip', []) || []) : ls.map(l => U.clone(l));
        if (!src.length) { UI.toast('Nothing copied yet.', { type: 'warn' }); return; }
        const t = Player.time();
        const added = [];
        Ed.edit(() => src.forEach(s => {
          const c = M.cloneLayer(s); c.id = U.uid('l'); (c.fx || []).forEach(f => f.iid = U.uid('f'));
          if (!c.start && kind === 'paste') c.start = M.frame(p, t); else if (kind === 'paste' && !p.main.includes(s)) c.start = M.frame(p, t);
          p.layers.push(c); added.push(c);
        }), { structure: true });
        selected.clear(); added.forEach(a => selected.add(a.id)); syncSel(); UI.toast(src.length + ' object(s) ' + (kind === 'paste' ? 'pasted' : 'duplicated'), { type: 'ok', ms: 1400 });
      } else if (kind === 'delete') {
        if (!(await UI.confirm('Delete ' + ls.length + ' object' + (ls.length > 1 ? 's' : '') + '?', 'You can undo this with the Undo button.', 'Delete', true))) return;
        Ed.edit(() => { ls.forEach(l => { const f = M.find(p, l.id); if (f) f.arr.splice(f.i, 1); }); }, { structure: true, toolbar: true });
        selected.clear(); Ed.sel = null; Ed.renderToolbar(); Ed.updateOverlay(); Ed.timeline && Ed.timeline.render(); UI.toast('Deleted', { ms: 1200, action: { label: 'Undo', fn: () => Ed.undo() } });
      } else if (kind === 'split') {
        const t = Player.time(); let n = 0;
        Ed.edit(() => { ls.forEach(l => { const f = M.find(p, l.id); if (!f) return; if (t <= l.start + 0.05 || t >= l.start + l.dur - 0.05) return; const r = M.split(p, l.id, t); if (r) { selected.add(r[1].id); n++; } }); }, { structure: true });
        UI.toast(n ? n + ' object(s) split' : 'Move the playhead inside a selected clip to split.', { type: n ? 'ok' : 'warn', ms: 1800 });
      } else if (kind === 'link') {
        if (ls.length < 2) { UI.toast('Select 2 or more objects to link.', { type: 'warn' }); return; }
        const gid = U.uid('lg');
        Ed.edit(() => ls.forEach(l => { l.linkGroup = gid; })); UI.toast(ls.length + ' objects linked — move/scale/rotate together', { type: 'ok' });
      } else if (kind === 'unlink') {
        Ed.edit(() => ls.forEach(l => { l.linkGroup = null; l.group = null; })); UI.toast('Unlinked', { type: 'ok', ms: 1200 });
      } else if (kind === 'group') {
        if (ls.length < 2) { UI.toast('Select 2 or more objects to group.', { type: 'warn' }); return; }
        const gid = U.uid('grp');
        Ed.edit(() => ls.forEach(l => { l.group = gid; })); UI.toast(ls.length + ' objects grouped', { type: 'ok' });
      } else if (kind === 'ungroup') {
        Ed.edit(() => ls.forEach(l => { l.group = null; })); UI.toast('Ungrouped', { type: 'ok', ms: 1200 });
      } else if (kind === 'copyfx') {
        const l = ls[0];
        KV.set('attrClip', { fx: U.clone(l.fx || []), color: U.clone(l.color || {}), anim: U.clone(l.anim || {}), mask: U.clone(l.mask || {}), border: U.clone(l.border || {}), shadow: U.clone(l.shadow || {}), blend: l.blend || 'normal', changeBg: U.clone(l.changeBg || null) });
        UI.toast('Effects, grade, animation & mask copied', { type: 'ok', ms: 1600 });
      } else if (kind === 'pastefx') {
        const a = KV.get('attrClip', null); if (!a) { UI.toast('Copy style from a clip first.', { type: 'warn' }); return; }
        Ed.edit(() => ls.forEach(l => {
          l.fx = U.clone(a.fx || []).map(f => { const nf = M.newFx(f.id); Object.assign(nf.p, f.p || {}); nf.kf = f.kf || {}; nf.iid = U.uid('f'); return nf; }).filter(f => Cat.EFFECTS[f.id]);
          l.color = Object.assign({}, l.color, U.clone(a.color || {})); l.anim = U.clone(a.anim || { in: null, out: null, loop: null, combo: null }); l.mask = U.clone(a.mask || { on: false });
          l.border = U.clone(a.border || l.border); l.shadow = U.clone(a.shadow || l.shadow); l.blend = a.blend || 'normal'; l.changeBg = U.clone(a.changeBg || null);
        }), { toolbar: true });
        UI.toast('Style pasted on ' + ls.length + ' object(s)', { type: 'ok' });
      } else if (kind === 'tracks') {
        openTracksEditor();
      }
      if (sh && sh.isOpen()) renderObj();
    }
    function openTracksEditor() {
      renderObj();
      const box = h('div', { class: 'col', style: 'gap:8px' });
      M.all(p).forEach(l => {
        const inp = h('input', { class: 'input', value: l.name || '', maxlength: 40, style: 'min-height:38px;font-size:14px', 'aria-label': 'Layer name' });
        inp.addEventListener('change', () => { Ed.edit(() => { l.name = inp.value.trim().slice(0, 40) || l.name; }); });
        box.appendChild(h('div', { class: 'row', style: 'gap:6px;flex-wrap:wrap;padding:6px 0;border-bottom:1px solid var(--border)' },
          ic(M.TYPE_NAMES[l.type] === 'Audio' ? 'music' : 'layers', 'sm'), h('div', { class: 'grow', style: 'min-width:120px' }, inp),
          h('button', { class: 'ibtn sm', 'aria-label': 'Hide layer', onclick: (e) => { Ed.edit(() => { l.hidden = !l.hidden; }); e.currentTarget.classList.toggle('on', l.hidden); } }, ic(l.hidden ? 'eyeoff' : 'eye', 'sm')),
          h('button', { class: 'ibtn sm', 'aria-label': 'Lock layer', onclick: (e) => { Ed.edit(() => { l.locked = !l.locked; }); e.currentTarget.classList.toggle('on', l.locked); } }, ic(l.locked ? 'lock' : 'unlock', 'sm')),
          l.type === 'audio' || l.type === 'video' ? h('button', { class: 'ibtn sm', 'aria-label': 'Mute layer', onclick: (e) => { Ed.edit(() => { l.muted = !l.muted; }); e.currentTarget.classList.toggle('on', l.muted); } }, ic('mute', 'sm')) : null));
      });
      UI.sheet({ title: 'Edit Tracks', body: h('div', { class: 'col', style: 'gap:8px' }, h('div', { class: 't-cap muted', text: 'Rename layers, hide, lock or mute tracks. Changes save automatically.' }), box) });
    }
    function startPreviewPick() {
      if (sh) sh.close();
      pickMode = true;
      const bar = h('div', { class: 'card', style: 'position:absolute;left:8px;right:8px;top:8px;z-index:20;padding:8px 10px;display:flex;align-items:center;gap:8px;background:rgba(8,13,22,.94)' },
        ic('layers', 'sm'), h('div', { class: 'grow t-cap', text: 'Object pick: tap layers in the preview' }), h('span', { class: 'badge accent', id: 'objPickCount' }), h('button', { class: 'btn primary sm', onclick: () => cleanup(true) }, 'Done'));
      Ed.stage.appendChild(bar);
      const upd = () => { const b = bar.querySelector('#objPickCount'); if (b) b.textContent = selected.size + ' selected'; };
      upd();
      const onClick = (e) => {
        if (!Ed.p || !pickMode) return;
        e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
        const r = Ed.canvas.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width * Ed.p.width, py = (e.clientY - r.top) / r.height * Ed.p.height;
        const hit = hitLayerAt(px, py);
        if (!hit) { if (!e.shiftKey) selected.clear(); upd(); return; }
        if (selected.has(hit.id) && !e.shiftKey) selected.delete(hit.id); else selected.add(hit.id);
        Ed.sel = hit.id; Ed.renderToolbar(); Ed.updateOverlay(); Ed.timeline && Ed.timeline.render(); upd();
        if (bar.parentNode) bar.style.borderColor = 'var(--secondary)';
      };
      const onUp = (e) => { };
      Ed.stage.addEventListener('click', onClick, true);
      const cleanup = (reopen) => {
        pickMode = false; Ed.stage.removeEventListener('click', onClick, true); bar.remove();
        if (reopen) openObjectPanel(Array.from(selected));
      };
      Ed._objPickCleanup = () => cleanup(false);
    }
    function renderObj() {
      if (!sh || !sh.isOpen()) return;
      const body = sh.body; body.innerHTML = '';
      const all = M.all(p);
      const vis = all.filter(l => mainOnly ? p.main.includes(l) : true);
      const tabsEl = UI.seg([{ value: 'all', label: 'All (' + all.length + ')' }, { value: 'main', label: 'Main (' + p.main.length + ')' }], mainOnly ? 'main' : 'all', (v) => { mainOnly = v === 'main'; renderObj(); });
      body.append(
        h('div', { class: 't-cap muted', text: 'Select objects to Front, Move Here, Edit Tracks, Copy, Duplicate, Delete, Split, Link or Group. Tap rows below or pick directly on the preview.' }),
        tabsEl,
        h('div', { class: 'row', style: 'flex-wrap:wrap' },
          h('button', { class: 'btn secondary sm', onclick: () => { selected.clear(); vis.forEach(l => selected.add(l.id)); renderObj(); } }, 'Select all'),
          h('button', { class: 'btn secondary sm', onclick: () => { selected.clear(); renderObj(); } }, 'Clear'),
          h('button', { class: 'btn primary sm', onclick: startPreviewPick }, ic('move', 'sm'), 'Pick on preview')),
        h('div', { class: 'obj-bar' },
          h('button', { class: 'btn secondary sm', onclick: () => act('front') }, ic('up', 'sm'), 'Front'),
          h('button', { class: 'btn secondary sm', onclick: () => act('movehere') }, ic('move', 'sm'), 'Move Here'),
          h('button', { class: 'btn secondary sm', onclick: () => act('tracks') }, ic('list', 'sm'), 'Edit Tracks'),
          h('button', { class: 'btn secondary sm', onclick: () => act('copy') }, ic('copy', 'sm'), 'Copy'),
          h('button', { class: 'btn secondary sm', onclick: () => act('duplicate') }, ic('dup', 'sm'), 'Duplicate'),
          h('button', { class: 'btn secondary sm', onclick: () => act('split') }, ic('split', 'sm'), 'Split'),
          h('button', { class: 'btn secondary sm', onclick: () => act('link') }, ic('link', 'sm'), 'Link element'),
          h('button', { class: 'btn ghost sm', onclick: () => act('unlink') }, ic('unlock', 'sm'), 'Unlink'),
          h('button', { class: 'btn secondary sm', onclick: () => act('group') }, ic('layers', 'sm'), 'Group'),
          h('button', { class: 'btn ghost sm', onclick: () => act('ungroup') }, 'Ungroup'),
          h('button', { class: 'btn secondary sm', onclick: () => act('copyfx') }, ic('copy', 'sm'), 'Copy style'),
          h('button', { class: 'btn secondary sm', onclick: () => act('pastefx') }, ic('paste', 'sm'), 'Paste style'),
          h('button', { class: 'btn ghost sm', style: 'color:var(--error)', onclick: () => act('delete') }, ic('trash', 'sm'), 'Delete')),
        h('div', { class: 'row' }, h('span', { class: 'badge accent' }, selected.size + ' selected'), h('span', { class: 't-cap muted', text: 'Long lists scroll inside this panel' })));
      const list = h('div', { style: 'max-height:44vh;overflow:auto;margin-top:6px' });
      vis.slice().reverse().forEach(l => {
        const on = selected.has(l.id);
        const row = h('div', { class: 'obj-row' + (on ? ' sel' : ''), role: 'button', tabindex: '0', onclick: () => { if (on) selected.delete(l.id); else selected.add(l.id); syncSel(); renderObj(); } },
          h('div', { class: 'chk' }, on ? ic('check', 'xs') : null),
          h('div', { class: 'li-ic' }, ic(M.TYPE_NAMES[l.type] === 'Audio' ? 'music' : l.type === 'text' || l.type === 'caption' ? 'text' : l.type === 'shape' ? 'shapes' : l.type === 'video' ? 'video' : 'image', 'sm')),
          h('div', { class: 'grow', style: 'min-width:0' }, h('div', { class: 'li-t ell', text: objLabel(l) }), h('div', { class: 'li-s ell', text: (p.main.includes(l) ? 'Main track' : 'Overlay') + ' · ' + l.start.toFixed(1) + 's–' + (l.start + l.dur).toFixed(1) + 's' + (l.linkGroup ? ' · linked' : '') + (l.group ? ' · grouped' : '') + (l.hidden ? ' · hidden' : '') })),
          h('span', { class: 'badge dim' }, l.type));
        list.appendChild(row);
      });
      if (!vis.length) list.appendChild(UI.empty('layers', 'No layers yet. Add a video or photo first.'));
      body.appendChild(list);
    }
    sh = UI.sheet({ title: 'Object', body: h('div', { class: 'col', style: 'gap:8px' }), onClose: () => { syncSel(); } });
    renderObj();
  }

  /* =================================================================
     CC / XML LIBRARY — own XML format + Alight Motion best-effort importer
     ================================================================= */
  const AM_MAP = {
    lift: 'am_lift', exposure: 'am_exposure', brightcont2: 'am_brightcont2', satvib: 'am_satvib', channelmap: 'am_channelmap',
    highlightshadow: 'am_highlightshadow', colortemperature: 'am_colortemperature', threshold: 'am_threshold', spectralmap: 'am_spectralmap',
    gradientoverlay2: 'am_gradientoverlay2', edgeglow: 'am_edgeglow', longshadow2: 'am_longshadow2', fade: 'am_fade', softglow: 'am_softglow', glow: 'am_glow',
    gaussianblur: 'am_gaussianblur', innerblur: 'am_innerblur', zoomblur3: 'am_zoomblur3', motionblur3: 'am_motionblur3', motionblur: 'am_motionblur',
    motionblur2: 'am_motionblur2', motionblur4: 'am_motionblur4', dblur: 'am_dblur', sharpen: 'am_sharpen',
    tile: 'am_tile', randomdisplace: 'am_randomdisplace', fractalwarp4: 'am_fractalwarp4', wavewarp2: 'am_wavewarp2',
    turbulentdisplace3: 'am_turbulentdisplace3', circularripple: 'am_circularripple', displacemaprad: 'am_displacemaprad',
    streaks: 'am_streaks', rays: 'am_rays',
    pinchbulge2: 'am_pinchbulge2', pinchbulge: 'am_pinchbulge', stretchsegment: 'am_stretchsegment', wipe2: 'am_wipe2',
    flicker2: 'am_flicker2', blink2: 'am_blink2', oscillate: 'am_oscillate3', oscillate3: 'am_oscillate3', magnifybg: 'am_magnifybg', rgbsep: 'am_rgbsep',
    textspacing: 'am_textspacing', texttransform: 'am_texttransform', timequant: 'fx_flicker', rgbsep2: 'am_rgbsep',
    brightness: 'am_brightcont2', contrast: 'am_brightcont2', saturation: 'am_satvib', vibrance: 'am_satvib', blur: 'fx_blur', shake: 'fx_shake',
    vignette: 'fx_vignette', grain: 'fx_grain', glowsoft: 'am_softglow', zoomblur: 'fx_zoom_blur', motionblur5: 'am_motionblur4',
  };
  const AM_PROP = {
    am_exposure: { exposure: v => v * 100, gamma: v => v, offset: v => v * 100 },
    am_lift: { fill: v => v * 100 },
    am_brightcont2: { brightness: v => v * 100, contrast: v => v * 100 },
    am_satvib: { sat: v => v * 100, vib: v => v * 100, saturation: v => v * 100, vibrance: v => v * 100 },
    am_channelmap: { hue: v => v, sat: v => v * 100, contrast: v => v * 100 },
    am_highlightshadow: { highlights: v => v * 100, shadows: v => v * 100, midtones: v => v * 100, tone: v => v * 100 },
    am_colortemperature: { temp: v => v * 100, tint: v => v * 100, temperature: v => v * 100 },
    am_gradientoverlay2: { angle: v => v * 180 / Math.PI, scale: v => v, alpha: v => v <= 1 ? v * 100 : v, color1: v => v, color2: v => v },
    am_threshold: { threshold: v => v <= 1 ? v * 100 : v, amount: v => v <= 1 ? v * 100 : v, color: v => v },
    am_spectralmap: { amount: v => v <= 1 ? v * 100 : v, color1: v => v, color2: v => v },
    am_softglow: { radius: v => U.clamp(v / 4, 1, 80), strength: v => U.clamp(v, 0, 2), color: v => v },
    am_glow: { radius: v => U.clamp(v / 5, 1, 100), alpha: v => v <= 1 ? v * 100 : v, color: v => v, hardness: v => v <= 1 ? v * 100 : v },
    am_edgeglow: { amount: v => v <= 1 ? v * 100 : v, width: v => v, color: v => v },
    am_longshadow2: { amount: v => v <= 1 ? v * 100 : v, length: v => v, angle: v => v * 180 / Math.PI, color: v => v },
    am_fade: { inTime: v => v, outTime: v => v, in: v => v, out: v => v },
    am_flicker2: { freq: v => v, mag: v => v <= 1 ? v * 100 : v },
    am_blink2: { freq: v => v },
    am_wipe2: { angle: v => v, end: v => v, softness: v => v <= 1 ? v * 100 : v },
    am_tile: { scale: v => v, mirror: v => v },
    am_warp: {},
  };
  function normHex(v) { if (typeof v !== 'string') return v; let s = v.trim(); if (/^#[0-9a-f]{8}$/i.test(s)) s = '#' + s.slice(3); if (/^#[0-9a-f]{3,6}$/i.test(s)) return s.slice(0, 7).toUpperCase(); return v; }
  function amValue(el, ourDef, key, transform) {
    // returns {v, kf?}
    const kfs = Array.from(el.children).filter(c => c.tagName.toLowerCase() === 'kf');
    const valAttr = el.getAttribute('value');
    const conv = (raw) => {
      let v;
      if (ourDef && ourDef.type === 'num') v = parseFloat(raw);
      else if (ourDef && ourDef.type === 'bool') v = String(raw) === 'true' || raw === '1';
      else if (ourDef && ourDef.type === 'color') v = normHex(raw);
      else v = raw;
      if (typeof v === 'number' && !isFinite(v)) v = ourDef.def;
      if (transform && typeof v === 'number') v = transform(v);
      if (ourDef && ourDef.type === 'num') v = U.clamp(v, ourDef.min, ourDef.max);
      return v;
    };
    if (kfs.length) {
      const arr = kfs.map(k => ({ t: parseFloat(k.getAttribute('t')) || 0, v: conv(k.getAttribute('v')), e: { type: 'linear' } })).filter(x => x.v !== undefined && isFinite(x.t));
      arr.sort((a, b) => a.t - b.t);
      return { kf: arr, v: arr.length ? arr[0].v : conv(valAttr) };
    }
    if (valAttr !== null) return { v: conv(valAttr) };
    return null;
  }
  function parseAmXml(text, fileName) {
    let doc;
    try { doc = new DOMParser().parseFromString(text, 'application/xml'); } catch (e) { throw new Error('Could not read this XML file.'); }
    if (!doc || doc.querySelector('parsererror')) throw new Error('This isn\'t a valid XML file.');
    const root = doc.documentElement;
    if (root.tagName.toLowerCase() !== 'scene') throw new Error('Not an Alight Motion scene XML.');
    const A = { width: parseFloat(root.getAttribute('width')) || 1080, height: parseFloat(root.getAttribute('height')) || 1080, total: (parseFloat(root.getAttribute('totalTime')) || 0) / 1000, fps: parseFloat(root.getAttribute('fps')) || 30, title: root.getAttribute('title') || fileName || 'Imported CC' };
    const fx = [], fxSeen = {}, unsupported = {}, supportedCounts = {};
    let count = 0;
    doc.querySelectorAll('effect').forEach(el => {
      const id = el.getAttribute('id') || ''; if (!id) return; count++;
      const short = id.split('.').pop();
      const ours = AM_MAP[short] || (Cat.EFFECTS[id] ? id : null);
      if (!ours || !Cat.EFFECTS[ours]) { unsupported[short] = (unsupported[short] || 0) + 1; return; }
      const def = Cat.EFFECTS[ours];
      const nf = { iid: 'imp_' + U.uid('f'), id: ours, p: {}, kf: {} };
      for (const k in def.params) nf.p[k] = def.params[k].def;
      const pm = AM_PROP[ours] || {};
      Array.from(el.children).forEach(pr => {
        if (pr.tagName.toLowerCase() !== 'property') return;
        const nm = pr.getAttribute('name');
        // map AM property name to our param name (same name or known aliases)
        let target = nm;
        const aliases = { radius: 'radius', strength: 'strength', colour: 'tint', color: def.params.tint ? 'tint' : (def.params.color ? 'color' : 'color1'), saturation: 'sat', vibrance: 'vib', brightness: 'brightness', contrast: 'contrast', amount: 'amount', angle: 'angle', scale: 'scale', alpha: 'alpha', end: 'end', softness: 'softness', fill: 'fill', exposure: 'exposure', gamma: 'gamma', offset: 'offset', hue: 'hue', tint: 'tint', temp: 'temp', fillColor: 'color', highlights: 'highlights', shadows: 'shadows', highlightsTint: null, shadowsTint: null, radiusScale: null };
        if (!def.params[nm] && aliases[nm] && def.params[aliases[nm]]) target = aliases[nm];
        if (!def.params[target]) return;
        const r = amValue(pr, def.params[target], target, pm[target]);
        if (!r) return;
        if (r.kf && r.kf.length) nf.kf[target] = r.kf;
        if (r.v !== undefined) nf.p[target] = r.v;
      });
      // normalise keyframes for params; keep effect stack manageable (dedupe identical id+values)
      const sig = ours + ':' + JSON.stringify(nf.p) + ':' + (nf.kf && Object.keys(nf.kf).length ? 'kf' : '');
      if (fxSeen[sig]) return;
      fxSeen[sig] = 1; fx.push(nf); supportedCounts[ours] = (supportedCounts[ours] || 0) + 1;
    });
    // text overlays (best effort, flat conversion)
    const overlays = [];
    doc.querySelectorAll('text').forEach(t => {
      const contentEl = t.querySelector('content');
      const str = (t.getAttribute('label') || (contentEl && contentEl.textContent) || '').trim().slice(0, 120);
      if (!str) return;
      const loc = t.querySelector('transform > location'), sc = t.querySelector('transform > scale'), rot = t.querySelector('transform > rotation');
      let [lx, ly] = (loc && loc.getAttribute('value') || '0,0').split(',').map(Number);
      let [sx, sy] = (sc && sc.getAttribute('value') || '1,1').split(',').map(Number);
      const st = (parseFloat(t.getAttribute('startTime')) || 0) / 1000, en = (parseFloat(t.getAttribute('endTime')) || 0) / 1000;
      const fontAttr = t.getAttribute('font') || '';
      const fill = (t.querySelector('fillColor') && t.querySelector('fillColor').getAttribute('value')) || t.getAttribute('fillColor') || '';
      let font = 'poppins'; const fm = fontAttr.match(/name=([^&]+)/); if (fm) { const fn = decodeURIComponent(fm[1]).toLowerCase(); if (fn.includes('eczar')) font = 'mukta'; else if (fn.includes('montserrat')) font = 'montserrat'; else if (fn.includes('poppins')) font = 'poppins'; }
      if (U.hasDevanagari(str)) font = 'mukta';
      let color = '#FFFFFF'; try { if (fill && fill.startsWith('#')) { if (fill.length === 9) color = '#' + fill.slice(3, 9).toUpperCase(); else if (fill.length === 7) color = fill.toUpperCase(); } } catch (e) { }
      overlays.push({ str, x: lx, y: ly, width: A.width, height: A.height, start: Math.max(0, st), end: en > st ? en : st + 2, fontSize: parseFloat(t.getAttribute('size')) || 18, scale: Math.abs(sx) || 1, rot: parseFloat((rot && rot.getAttribute('value')) || t.getAttribute('rotation') || 0) || 0, font, color });
    });
    const mediaCount = doc.querySelectorAll('media').length;
    const fonts = Array.from(new Set(Array.from(doc.querySelectorAll('text')).map(t => t.getAttribute('font')).filter(f => f && f.startsWith('googlefonts'))));
    const report = { totalEffects: count, supported: fx.length, supportedCounts, unsupported: Object.entries(unsupported).sort((a, b) => b[1] - a[1]).map(([k, n]) => ({ id: k, n })), missingMedia: mediaCount, fonts, overlays: overlays.length, width: A.width, height: A.height, duration: A.total, fps: A.fps, source: 'Alight Motion XML' };
    return { name: String(A.title).replace(/\.xml$/i, '').slice(0, 60), desc: 'Imported Alight Motion XML · ' + count + ' effects, ' + overlays.length + ' text overlays', author: 'Alight Motion CC', ratio: Math.abs(A.width / A.height - 16 / 9) < 0.05 ? '16:9' : Math.abs(A.width / A.height - 1) < 0.05 ? '1:1' : '9:16', fx, overlays, report, am: A };
  }
  function parseOwnXml(text) {
    const doc = new DOMParser().parseFromString(text, 'application/xml');
    if (!doc || doc.querySelector('parsererror') || doc.documentElement.tagName.toLowerCase() !== 'memixml') return null;
    const root = doc.documentElement, type = root.getAttribute('type') || 'cc';
    if (type === 'project') { const j = root.querySelector('project'); const raw = j && (j.textContent || '').trim(); if (!raw) throw new Error('Project XML is damaged.'); return { kind: 'project', project: JSON.parse(raw), name: root.getAttribute('name') || 'Imported project' }; }
    if (type === 'cc') {
      const fx = [];
      doc.querySelectorAll('stack:first-of-type > effect').forEach(el => {
        const id = el.getAttribute('id'); const def = Cat.EFFECTS[id]; if (!def) return;
        const nf = { iid: U.uid('f'), id, p: {}, kf: {} }; for (const k in def.params) nf.p[k] = def.params[k].def;
        el.querySelectorAll('p').forEach(p => {
          const k = p.getAttribute('k'); if (!def.params[k]) return; const raw = p.getAttribute('v'); let v = raw;
          if (def.params[k].type === 'num') v = parseFloat(raw); else if (def.params[k].type === 'bool') v = raw === 'true'; else if (def.params[k].type === 'color') v = normHex(raw);
          nf.p[k] = v;
        });
        fx.push(nf);
      });
      const overlays = [];
      doc.querySelectorAll('overlays > text').forEach(t => { overlays.push({ str: t.textContent || '', x: parseFloat(t.getAttribute('x')) || 0, y: parseFloat(t.getAttribute('y')) || 0, width: parseFloat(t.getAttribute('width')) || 1080, height: parseFloat(t.getAttribute('height')) || 1080, start: parseFloat(t.getAttribute('start')) || 0, end: parseFloat(t.getAttribute('end')) || 2, scale: parseFloat(t.getAttribute('scale')) || 1, font: t.getAttribute('font') || 'poppins', color: t.getAttribute('color') || '#FFFFFF', rot: parseFloat(t.getAttribute('rot')) || 0 }); });
      return { kind: 'cc', cc: { name: root.getAttribute('name') || 'Imported CC', desc: root.getAttribute('desc') || 'MemiCut XML CC', author: root.getAttribute('author') || 'CC', ratio: root.getAttribute('ratio') || '9:16', fx, overlays, requires: (root.getAttribute('requires') || '').split(',').filter(Boolean), builtin: false, createdAt: Date.now() } };
    }
    return null;
  }
  function ccToXml(cc) {
    const esc = (s) => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));
    let x = `<memixml version="3" type="cc" name="${esc(cc.name)}" desc="${esc(cc.desc || '')}" author="${esc(cc.author || 'User')}" ratio="${esc(cc.ratio || '9:16')}" requires="${esc((cc.requires || []).join(','))}">\n  <stack>\n`;
    (cc.fx || []).forEach(f => { x += `    <effect id="${esc(f.id)}">`; for (const k in (f.p || {})) x += `<p k="${esc(k)}" v="${esc(f.p[k])}"/>`; x += `</effect>\n`; });
    x += '  </stack>\n';
    if (cc.overlays && cc.overlays.length) { x += '  <overlays>\n'; cc.overlays.forEach(o => { x += `    <text x="${o.x}" y="${o.y}" width="${o.width}" height="${o.height}" start="${o.start}" end="${o.end}" scale="${o.scale}" font="${esc(o.font)}" color="${esc(o.color)}" rot="${o.rot || 0}">${esc(o.str)}</text>\n`; }); x += '  </overlays>\n'; }
    return x + '</memixml>\n';
  }
  function ccRequires(fx) { const set = new Set(); (fx || []).forEach(f => { const pk = packOfEffect(f.id); if (pk) set.add(pk); }); return Array.from(set); }
  function ccStack(fx) { return (fx || []).map(f => { const nf = M.newFx(f.id); Object.assign(nf.p, f.p || {}); nf.kf = f.kf || {}; return nf; }).filter(f => Cat.EFFECTS[f.id]); }

  /* built-in CC library (pre-made looks, using our AM-compatible modules) */
  const BUILTIN_CC = [
    { id: 'cc_white_hdr', name: 'White HDR', desc: 'Bright clean HDR look — the viral WHITE HDR CC.', author: 'MemiCut Official', ratio: '1:1', builtin: true, fx: [
      { id: 'am_lift', p: { fill: 2 } }, { id: 'am_exposure', p: { exposure: 14, gamma: 1.05 } }, { id: 'am_brightcont2', p: { brightness: 4, contrast: 12 } }, { id: 'am_satvib', p: { sat: 10, vib: 12 } }, { id: 'am_softglow', p: { radius: 18, strength: 0.5, tint: '#FFFFFF' } }, { id: 'am_sharpen', p: { amount: 28 } } ] },
    { id: 'cc_after_hours', name: 'After Hours — CR7', desc: 'Cinematic dark teal grade with warm skin and soft glow.', author: 'MemiCut Official', ratio: '1:1', builtin: true, fx: [
      { id: 'am_lift', p: { fill: 1 } }, { id: 'am_exposure', p: { exposure: 18, gamma: 1.0 } }, { id: 'am_highlightshadow', p: { highlights: 14, shadows: -12, tone: 4 } }, { id: 'am_colortemperature', p: { temp: 10, tint: -3 } }, { id: 'am_gradientoverlay2', p: { color1: '#0B2A3A', color2: '#000000', angle: 300, scale: 1.2, alpha: 22, mode: 'overlay' } }, { id: 'am_softglow', p: { radius: 16, strength: 0.45, tint: '#BFDBFE' } }, { id: 'am_gaussianblur', p: { strength: 3 } } ] },
    { id: 'cc_tere_vaste', name: 'Tere Vaste — Hindi Edit', desc: 'Warm romantic grade with dreamy wave and soft glow. Hindi text overlays supported.', author: 'MemiCut Official', ratio: '9:16', builtin: true, fx: [
      { id: 'am_lift', p: { fill: 3 } }, { id: 'am_exposure', p: { exposure: 26, gamma: 1.05 } }, { id: 'am_colortemperature', p: { temp: 16, tint: 4 } }, { id: 'am_satvib', p: { sat: -6, vib: 14 } }, { id: 'am_softglow', p: { radius: 24, strength: 0.6, tint: '#FFE4D6' } }, { id: 'am_wavewarp2', p: { amp: 10, freq: 2.5, speed: 0.5 } }, { id: 'am_gradientoverlay2', p: { color1: '#FF9A8B', color2: '#1A1A2E', angle: 120, scale: 1, alpha: 16, mode: 'screen' } }, { id: 'fx_vignette', p: { amount: 32, softness: 55 } } ] },
    { id: 'cc_8bit_thug', name: '8bit Thug Edit', desc: 'High contrast punchy grade with flicker and cool highlights.', author: 'MemiCut Official', ratio: '9:16', builtin: true, fx: [
      { id: 'am_lift', p: { fill: 1 } }, { id: 'am_exposure', p: { exposure: 34, gamma: 1.08 } }, { id: 'am_brightcont2', p: { brightness: 2, contrast: 22 } }, { id: 'am_colortemperature', p: { temp: -12, tint: 2 } }, { id: 'am_satvib', p: { sat: 8, vib: 18 } }, { id: 'am_softglow', p: { radius: 14, strength: 0.4, tint: '#D6E4FF' } }, { id: 'am_flicker2', p: { freq: 10, mag: 4 } } ] },
    { id: 'cc_aesthetic', name: 'Aesthetic Spiritual', desc: 'Soft dreamy glow with lifted blacks and bright halo.', author: 'MemiCut Official', ratio: '1:1', builtin: true, fx: [
      { id: 'am_lift', p: { fill: 3 } }, { id: 'am_exposure', p: { exposure: 22, gamma: 1.0 } }, { id: 'am_satvib', p: { sat: -10, vib: 8 } }, { id: 'am_softglow', p: { radius: 30, strength: 0.75, tint: '#FFF4D6' } }, { id: 'am_edgeglow', p: { color: '#FFE9B0', amount: 35, width: 3 } }, { id: 'am_gradientoverlay2', p: { color1: '#FFE8B0', color2: '#1B1B3A', angle: 110, scale: 1.1, alpha: 20, mode: 'screen' } }, { id: 'am_fade', p: { inTime: 0.25, outTime: 0.3 } } ] },
    { id: 'cc_anand', name: 'Anand Edit', desc: 'Simple colour grade + flicker preset — works even without heavy packs.', author: 'MemiCut Official', ratio: '1:1', builtin: true, fx: [
      { id: 'am_lift', p: { fill: 1 } }, { id: 'am_exposure', p: { exposure: 12, gamma: 1.05 } }, { id: 'am_brightcont2', p: { brightness: 3, contrast: 14 } }, { id: 'am_satvib', p: { sat: 10, vib: 14 } }, { id: 'am_colortemperature', p: { temp: 6, tint: 0 } }, { id: 'am_flicker2', p: { freq: 12, mag: 4 } } ] },
    { id: 'cc_anime_neon', name: 'Anime Neon Night', desc: 'CapCut-style anime neon pop with crisp HDR and glow.', author: 'MemiCut Official', ratio: '9:16', builtin: true, fx: [
      { id: 'fx_cap_anime', p: { glow: 45, sat: 28, temp: 2 } }, { id: 'fx_cap_hdr', p: { contrast: 26, sat: 18, sharp: 40 } }, { id: 'am_gradientoverlay2', p: { color1: '#6D28D9', color2: '#0EA5E9', angle: 125, scale: 1.1, alpha: 22, mode: 'screen' } }, { id: 'fx_vignette', p: { amount: 30, softness: 60 } } ] },
  ].map(c => Object.assign({}, c, { requires: ccRequires(c.fx), builtin: true }));

  async function listCC() {
    const usr = (await DB.list('lib', 'cc:')).map(x => x.value).filter(Boolean).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    return { builtin: BUILTIN_CC, user: usr, all: usr.concat(BUILTIN_CC) };
  }
  async function saveCC(cc) {
    const rec = Object.assign({ id: U.uid('cc'), author: 'You', builtin: false, createdAt: Date.now(), desc: '' }, cc);
    rec.requires = ccRequires(rec.fx); if (rec.overlays && rec.overlays.length) { /* keep */ }
    await DB.put('lib', 'cc:' + rec.id, rec);
    return rec;
  }
  async function removeCC(id) { await DB.del('lib', 'cc:' + id); }

  async function ensureCCPacks(cc) {
    const need = Array.from(new Set((cc.requires || []).concat(ccRequires(cc.fx))));
    const missing = need.filter(pk => !packUsable(pk));
    if (!missing.length) return { ok: true, installed: 0 };
    for (const pk of missing) {
      const pack = packById(pk);
      if (LITE && pack && !pack.lite) { await UI.alert('Needs Memi Motion', '“' + cc.name + '” needs the “' + (pack ? pack.name : pk) + '” pack, which is only in Memi Motion. MemiCut Lite stays light.', 'info', 'info'); return { ok: false, reason: 'lite' }; }
    }
    const ok = await UI.dialog({ title: 'Download required packs?', text: '“' + cc.name + '” needs: ' + missing.map(pk => { const p = packById(pk); return p ? p.name + ' (' + U.bytes(p.size) + ')' : pk; }).join(', ') + '.\n\nDownload now? Packs work offline and can be deleted later.', icon: 'download', actions: [{ label: 'Cancel', kind: 'secondary', value: false }, { label: 'Download packs', kind: 'primary', value: true }], cancelValue: false });
    if (!ok) return { ok: false, reason: 'cancel' };
    const b = Shell.busy('Downloading packs…', { progress: true });
    try {
      let i = 0;
      for (const pk of missing) { await installPack(pk, (f, txt) => b.set((i + f) / missing.length, txt)); i++; }
      b.close(); UI.toast(missing.length + ' pack(s) installed', { type: 'ok' });
      return { ok: true, installed: missing.length };
    } catch (e) { b.close(); UI.alert('Download failed', e.message || 'Could not download packs.', 'alert', 'err'); return { ok: false, reason: 'error' }; }
  }
  function applyCCObject(p, cc, o = {}) {
    const mediaTypes = ['video', 'image', 'placeholder', 'solid'];
    const targets = o.targets || p.main.filter(l => mediaTypes.includes(l.type)).concat(p.layers.filter(l => mediaTypes.includes(l.type)));
    let applied = 0, fxAdded = 0;
    const cap = (p.mode === 'motion') ? 16 : (p.mode === 'pro' ? 12 : 8);
    targets.forEach(l => {
      l.fx = l.fx || [];
      ccStack(cc.fx).forEach(f => {
        const ex = l.fx.find(x => x.id === f.id);
        if (ex) { ex.p = Object.assign({}, f.p); ex.kf = U.clone(f.kf || {}); fxAdded++; }
        else if (l.fx.length < cap) { l.fx.push(f); fxAdded++; }
      });
      applied++;
    });
    // optional text overlays from XML
    let overlaysAdded = 0;
    if (cc.overlays && cc.overlays.length && o.addOverlays !== false && o.copyOverlays) {
      const D = M.duration(p) || 5, S = Math.min(p.width, p.height), am = cc.am || { width: p.width, height: p.height };
      cc.overlays.slice(0, 12).forEach(ov => {
        const st = Math.max(0, Math.min(D - 0.2, ov.start || 0)); const en = Math.max(st + 0.3, Math.min(D, ov.end || st + 2));
        const l = M.newLayer(p, 'text', { start: st, dur: en - st, name: String(ov.str).slice(0, 22), text: { str: ov.str, font: ov.font || (U.hasDevanagari(ov.str) ? 'mukta' : 'poppins'), size: Math.round(S * U.clamp(0.06 * (ov.scale || 1), 0.035, 0.2)), color: ov.color || '#FFFFFF', stroke: { w: Math.max(2, Math.round(S * 0.004)), color: '#000000' }, box: { on: false, color: '#0D1420', op: 1, pad: 16, r: 12 }, anim: { in: { id: 'ta_pop', dur: 0.3 }, out: null, loop: null } } });
        l.tr.x = am.width ? (ov.x / am.width) * p.width : p.width / 2; l.tr.y = am.height ? (ov.y / am.height) * p.height : p.height / 2; if (ov.rot) l.tr.rot = ov.rot;
        p.layers.push(l); overlaysAdded++;
      });
    }
    return { applied, fxAdded, overlaysAdded };
  }
  function ccReportHtml(cc) {
    const r = cc.report || {};
    const packs = (cc.requires || ccRequires(cc.fx)).map(pk => { const p = packById(pk); return p ? p.name : pk; });
    return h('div', { class: 'col', style: 'gap:8px' },
      h('div', { class: 't-cap muted', text: cc.desc || 'CC preset' }),
      h('div', { class: 'row', style: 'flex-wrap:wrap' }, h('span', { class: 'badge accent' }, (cc.fx || []).length + ' effects'), cc.ratio ? h('span', { class: 'badge dim' }, cc.ratio) : null, packs.length ? h('span', { class: 'badge dim' }, 'Packs: ' + packs.join(', ')) : h('span', { class: 'badge ok' }, 'No extra packs')),
      r.totalEffects !== undefined ? h('div', { class: 'card', style: 'padding:10px 12px;font-size:12.5px;line-height:18px' },
        h('div', { text: 'Source: Alight Motion XML · ' + r.totalEffects + ' effects found, ' + (r.supported || 0) + ' unique mapped' }),
        h('div', { text: 'Text overlays: ' + (r.overlays || 0) + ' · Media refs missing: ' + (r.missingMedia || 0) + ' (base media is not inside XML)' }),
        r.unsupported && r.unsupported.length ? h('div', { class: 'muted', style: 'margin-top:4px', text: 'Unsupported (skipped): ' + r.unsupported.slice(0, 8).map(x => x.id + '×' + x.n).join(', ') + (r.unsupported.length > 8 ? '…' : '') }) : h('div', { class: 'muted', text: 'All supported effect types mapped ✓' }),
        r.fonts && r.fonts.length ? h('div', { class: 'muted', style: 'margin-top:4px', text: 'Fonts: Google fonts are fetched automatically; custom imported fonts use a fallback.' }) : null) : null);
  }
  async function openCCDetail(cc, mode) {
    let addOv = false;
    const body = h('div', { class: 'col', style: 'gap:10px' }, ccReportHtml(cc));
    if (cc.overlays && cc.overlays.length) {
      body.appendChild(h('div', { class: 'row', style: 'justify-content:space-between' }, h('span', { text: 'Also add ' + cc.overlays.length + ' text overlay(s) from CC' }), UI.switch(false, (v) => { addOv = v; }, 'Add text overlays')));
    }
    const btn = h('button', { class: 'btn primary block' }, ic('check', 'sm'), mode === 'editor' || mode === 'pickProject' ? 'Apply CC' : mode === 'info' ? 'Close' : 'Save to My CC');
    const sh = UI.sheet({ title: cc.name || 'CC', body, footer: btn });
    btn.onclick = async () => {
      if (mode === 'info') { sh.close(); return; }
      if (mode === 'editor' || mode === 'pickProject') {
        const ok = await ensureCCPacks(cc); if (!ok.ok) return;
        sh.close();
        if (mode === 'editor' && !Ed.p) { await pickProjectAndApply(cc, addOv); return; }
        if (mode === 'editor') {
          const sel = Ed.layer(), isVis = sel && M.isVisual(sel);
          Ed.edit(() => {
            const res = sel && isVis ? applyCCObject(Ed.p, cc, { targets: [sel], addOverlays: addOv }) : applyCCObject(Ed.p, cc, { addOverlays: addOv });
            if (addOv) addOverlaysFromCC(Ed.p, cc);
          }, { structure: true, toolbar: true });
          Ed.renderToolbar(); Ed.updateOverlay(); Ed.timeline && Ed.timeline.render();
          UI.toast('CC applied ✓ ' + (cc.report && cc.report.unsupported && cc.report.unsupported.length ? 'Some effects skipped — see CC info.' : ''), { type: 'ok', ms: 2400 });
        } else {
          await pickProjectAndApply(cc, addOv);
        }
      } else {
        const saved = await saveCC(Object.assign({}, cc, { builtin: false, author: 'You', id: undefined }));
        sh.close(); UI.toast('Saved to My CC', { type: 'ok' }); CCUI.refresh && CCUI.refresh();
      }
    };
  }
  function addOverlaysFromCC(p, cc) {
    if (!cc.overlays || !cc.overlays.length) return 0;
    const D = M.duration(p) || 5, S = Math.min(p.width, p.height), am = cc.am || { width: p.width, height: p.height };
    let n = 0;
    cc.overlays.slice(0, 12).forEach(ov => {
      const st = Math.max(0, Math.min(D - 0.2, ov.start || 0)); const en = Math.max(st + 0.3, Math.min(D, ov.end || st + 2));
      const l = M.newLayer(p, 'text', { start: st, dur: en - st, name: String(ov.str).slice(0, 22), text: { str: ov.str, font: ov.font || (U.hasDevanagari(ov.str) ? 'mukta' : 'poppins'), size: Math.round(S * U.clamp(0.06 * (ov.scale || 1), 0.035, 0.2)), color: ov.color || '#FFFFFF', stroke: { w: Math.max(2, Math.round(S * 0.004)), color: '#000000' }, box: { on: false, color: '#0D1420', op: 1, pad: 16, r: 12 }, anim: { in: { id: 'ta_pop', dur: 0.3 }, out: null, loop: null } } });
      l.tr.x = am.width ? (ov.x / am.width) * p.width : p.width / 2; l.tr.y = am.height ? (ov.y / am.height) * p.height : p.height / 2; if (ov.rot) l.tr.rot = ov.rot;
      p.layers.push(l); n++;
    });
    return n;
  }
  async function pickProjectAndApply(cc, addOv) {
    const list = await Projects.list();
    if (!list.length) { UI.alert('No projects yet', 'Create a project and add your video first, then open it in the editor and apply this CC from the CC panel. Or open a project now and import CC there.', 'info', 'info'); return; }
    const sh = UI.sheet({ title: 'Apply CC — choose project', body: h('div', { class: 'col', style: 'gap:0;margin:0 -16px' }) });
    if (!list.length) { sh.body.appendChild(UI.empty('folder', 'No projects yet.')); return; }
    list.slice(0, 30).forEach(e => sh.body.appendChild(h('button', { class: 'li', style: 'width:100%;text-align:left', onclick: async () => {
      sh.close();
      const p = await Projects.load(e.id); if (!p) { UI.toast('Project not found', { type: 'err' }); return; }
      applyCCObject(p, cc, { addOverlays: addOv });
      if (addOv) addOverlaysFromCC(p, cc);
      await Projects.save(p, { touch: true });
      Session.p = null;
      Nav.go('editor', { id: p.id });
      UI.toast('CC applied to ' + e.name, { type: 'ok' });
    } }, h('div', { class: 'li-ic' }, ic('film', 'sm')), h('div', { class: 'grow', style: 'min-width:0' }, h('div', { class: 'li-t ell', text: e.name }), h('div', { class: 'li-s', text: U.dur(e.dur) + ' · ' + (e.layers || 0) + ' layers' })), ic('chevr', 'sm'))));
  }
  function saveCCFromEditor() {
    const p = Ed.p; if (!p) return;
    const sel = Ed.layer(); const l = (sel && M.isVisual(sel)) ? sel : p.main.find(x => M.isVisual(x) && (x.fx || []).length);
    if (!l || !(l.fx || []).length) { UI.toast('Select a clip that has effects/filters first.', { type: 'warn' }); return; }
    const nameInp = h('input', { class: 'input', placeholder: 'CC name (e.g. My Cool Grade)', maxlength: 50, 'aria-label': 'CC name' });
    const descInp = h('input', { class: 'input', placeholder: 'Short description (optional)', maxlength: 90, 'aria-label': 'CC description' });
    const btn = h('button', { class: 'btn primary block' }, ic('bookmark', 'sm'), 'Save CC');
    const sh = UI.sheet({ title: 'Save as CC / XML', body: h('div', { class: 'col', style: 'gap:12px' }, h('div', { class: 't-cap muted', text: 'Saves ' + (l.fx || []).length + ' effect(s) on “' + (l.name || 'layer') + '” as a reusable CC. Export it as a .xml file to share with other editors.' }), UI.field('CC name', nameInp), UI.field('Description', descInp)), footer: btn });
    btn.onclick = async () => {
      const nm = nameInp.value.trim() || (l.name || 'My CC');
      const rec = await saveCC({ name: nm, desc: descInp.value.trim() || 'My custom CC', ratio: M.ratioOf(p), fx: U.clone(l.fx || []) });
      sh.close(); UI.toast('Saved to My CC ✓', { type: 'ok' });
      const sh2 = UI.sheet({ title: 'CC saved', body: h('div', { class: 'col', style: 'gap:10px' }, h('div', { class: 't-cap muted', text: '“' + rec.name + '” is in CC / XML → Mine. You can apply it to any project or export it as XML.' }), h('button', { class: 'btn secondary block', onclick: async () => { sh2.close(); await exportCCFile(rec); } }, ic('share', 'sm'), 'Export CC as .xml'), h('button', { class: 'btn primary block', onclick: () => { sh2.close(); Nav.go('cc'); } }, 'Open CC Library')) });
    };
  }
  async function exportCCFile(cc) {
    const xml = ccToXml(cc);
    const blob = new Blob([xml], { type: 'application/xml' });
    await Shell.shareBlob(blob, Crea.safeName(cc.name || 'CC') + '.xml', cc.name || 'MemiCut CC');
  }
  async function importCCFile(fileOrText, fileName) {
    let text;
    if (typeof fileOrText === 'string') text = fileOrText; else { if (fileOrText.size > 15 * 1048576) throw new Error('XML file is too large (max 15 MB).'); text = await fileOrText.text(); }
    // own memixml?
    if (/<memixml[\s>]/i.test(text)) {
      const r = parseOwnXml(text);
      if (r && r.kind === 'project') { const p = M.normalize(r.project); p.id = U.uid('p'); p.name = r.name || p.name || 'Imported project'; p.createdAt = p.updatedAt = Date.now(); await Projects.save(p); UI.toast('Project XML imported', { type: 'ok' }); Nav.go('editor', { id: p.id }); return { kind: 'project', id: p.id }; }
      if (r && r.kind === 'cc') { const rec = await saveCC(r.cc); UI.toast('CC XML imported: ' + rec.name, { type: 'ok' }); return { kind: 'cc', cc: rec }; }
    }
    // Alight Motion project XML
    if (/<scene[\s>]/i.test(text)) {
      const parsed = parseAmXml(text, fileName || 'Imported CC');
      const cc = { name: parsed.name, desc: parsed.desc, author: parsed.author, ratio: parsed.ratio, fx: parsed.fx, overlays: parsed.overlays, report: parsed.report, am: parsed.am };
      return { kind: 'am', cc };
    }
    throw new Error('This XML isn\'t a MemiCut CC/XML or an Alight Motion scene XML.');
  }
  async function runImportCCFlow() {
    const files = await U.pickFiles('.xml,text/xml,application/xml,*/*', false); if (!files.length) return null;
    const b = Shell.busy('Reading XML CC…', { progress: true, text: files[0].name });
    try {
      b.set(0.4);
      const r = await importCCFile(files[0], files[0].name);
      b.set(0.8);
      await U.sleep(200); b.close();
      if (r.kind === 'cc') { CCUI.refresh && CCUI.refresh(); await openCCDetail(r.cc, 'save'); return r; }
      if (r.kind === 'am') {
        const body = h('div', { class: 'col', style: 'gap:10px' }, ccReportHtml(r.cc), h('div', { class: 't-cap muted', text: 'You can apply this CC to a project or keep it to use later. Missing media (memes, videos, audio) and custom fonts are not inside AM files; your own video becomes the main track.' }));
        const saveBtn = h('button', { class: 'btn secondary block', onclick: async () => { const rec = await saveCC(r.cc); sh.close(); UI.toast('Saved to My CC', { type: 'ok' }); if (Ed.p) { const ok = await ensureCCPacks(rec); if (ok.ok) { Ed.edit(() => { applyCCObject(Ed.p, rec, { addOverlays: false }); addOverlaysFromCC(Ed.p, rec); }, { structure: true }); Ed.timeline && Ed.timeline.render(); Ed.renderToolbar(); } } CCUI.refresh && CCUI.refresh(); } }, ic('bookmark', 'sm'), Ed.p ? 'Apply to current project & save' : 'Save to My CC');
        const pickBtn = h('button', { class: 'btn primary block', onclick: async () => { const rec = await saveCC(r.cc); sh.close(); const ok = await ensureCCPacks(rec); if (ok.ok) await pickProjectAndApply(rec, false); CCUI.refresh && CCUI.refresh(); } }, ic('folder', 'sm'), 'Save + apply to a project…');
        const sh = UI.sheet({ title: 'Alight Motion XML imported', body: h('div', { class: 'col', style: 'gap:10px' }, body, h('div', { class: 't-cap muted', text: 'Import report — only supported effects are mapped; skipped ones are listed above.' })), footer: pickBtn });
        if (!Ed.p) { pickBtn.replaceWith(pickBtn); }
        sh.body.appendChild(saveBtn);
      }
      if (r.kind === 'project') return r;
    } catch (e) { b.close(); UI.alert('XML import failed', e.message || 'Could not read this XML file.', 'alert', 'err'); return null; }
  }
  /* packages for the Repo directory (also fetched by pack store; fallback embedded if offline) */
  function makePackFiles() { return PACKS.map(p => ({ name: p.id + '.json', data: packPayload(p) })); }

  /* ---------- CC / XML screen ---------- */
  const CCUI = { refresh: null };
  function ccCard(cc, mode, onChanged) {
    const packs = (cc.requires || ccRequires(cc.fx)).map(pk => { const p = packById(pk); return p ? p : { id: pk, name: pk, lite: false }; });
    const missing = packs.filter(p => !packUsable(p.id));
    const ready = missing.length === 0;
    const fav = h('button', { class: 'ibtn sm' + (isFav('cc', cc.id) ? ' on' : ''), 'aria-label': 'Favorite CC', onclick: (e) => { e.stopPropagation(); toggleFav('cc', cc.id); fav.classList.toggle('on', isFav('cc', cc.id)); } }, ic('star', 'sm'));
    const exportBtn = h('button', { class: 'ibtn sm', 'aria-label': 'Export CC as XML', onclick: (e) => { e.stopPropagation(); exportCCFile(cc); } }, ic('share', 'sm'));
    const delBtn = !cc.builtin && cc.id ? h('button', { class: 'ibtn sm', 'aria-label': 'Delete CC', onclick: async (e) => { e.stopPropagation(); if (await UI.confirm('Delete CC?', '“' + cc.name + '” will be removed from My CC.', 'Delete', true)) { await removeCC(cc.id); onChanged && onChanged(); } } }, ic('trash', 'sm')) : null;
    const art = h('div', { class: 'cc-art' }, ic(cc.builtin ? 'sparkles' : 'layers', 'sm'));
    const card = h('div', { class: 'cc-card' },
      art,
      h('div', { class: 'grow', style: 'min-width:0' },
        h('div', { class: 'row', style: 'gap:6px' }, h('div', { class: 'li-t ell grow', text: cc.name || 'CC' }), h('span', { class: 'badge ' + (cc.builtin ? 'accent' : 'dim') }, cc.builtin ? 'Official' : 'Mine')),
        h('div', { class: 'li-s', style: 'margin-top:2px', text: cc.desc || ((cc.fx || []).length + ' effects') }),
        h('div', { class: 'row', style: 'flex-wrap:wrap;gap:5px;margin-top:6px' },
          h('span', { class: 'badge dim' }, (cc.fx || []).length + ' fx'),
          cc.overlays && cc.overlays.length ? h('span', { class: 'badge dim' }, cc.overlays.length + ' text') : null,
          ready ? h('span', { class: 'badge ok' }, 'Ready') : h('span', { class: 'badge dim' }, 'Needs ' + missing.map(p => p.name).join(', '))),
        h('div', { class: 'row', style: 'gap:6px;margin-top:8px;flex-wrap:wrap' },
          h('button', { class: 'btn primary sm', onclick: (e) => { e.stopPropagation(); noteRecent('cc', cc.id); if (mode === 'editor') openCCDetail(cc, 'editor'); else if (mode === 'pick') openCCDetail(cc, 'pickProject'); else openCCDetail(cc, 'editor'); } }, ready ? 'Apply' : (LITE && missing.some(p => !p.lite) ? 'Memi Motion' : 'Download & Apply')),
          h('button', { class: 'btn secondary sm', onclick: (e) => { e.stopPropagation(); openCCDetail(cc, 'info'); } }, 'Info'),
          exportBtn, fav, delBtn)),
      null);
    card.onclick = () => { noteRecent('cc', cc.id); openCCDetail(cc, mode === 'pick' ? 'pickProject' : 'editor'); };
    return card;
  }
  Nav.register('cc', () => {
    let cat = 'all', query = '', mode = 'pick';
    const listEl = h('div', { class: 'col', style: 'gap:10px;padding:8px 16px 20px' });
    const heroSub = h('p', { text: 'Pre-made CC looks + import Alight Motion XML. Open a project in the editor to apply directly.' });
    const search = h('input', { class: 'input', type: 'search', placeholder: 'Search CC / XML by name or effect…', 'aria-label': 'Search CC', oninput: U.debounce(() => { query = search.value.trim().toLowerCase(); render(); }, 120) });
    const el = h('div', null,
      h('div', { class: 'topbar' }, h('button', { class: 'ibtn', 'aria-label': 'Back', onclick: () => Nav.back() }, ic('back')), h('div', { class: 'title', text: 'CC / XML' }),
        h('button', { class: 'ibtn', 'aria-label': 'Import XML CC', title: 'Import XML (Alight Motion or MemiCut)', onclick: async () => { await runImportCCFlow(); render(); } }, ic('fileimp'))),
      h('div', { class: 'scroll' },
        h('div', { class: 'v3-hero' }, h('div', { class: 'ic-wrap' }, ic('layers', 'sm')), h('div', { class: 'grow' }, h('h3', { text: 'CC & XML presets' }), heroSub)),
        h('div', { class: 'pad', style: 'display:flex;flex-direction:column;gap:8px;padding-bottom:4px' }, search,
          h('div', { class: 'row', style: 'flex-wrap:wrap' },
            h('button', { class: 'btn primary sm', onclick: () => runImportCCFlow().then(render) }, ic('upload', 'sm'), 'Import XML / CC'),
            h('button', { class: 'btn secondary sm', onclick: () => { if (!Ed.p) { UI.toast('Open a project in the editor first, then Save as CC.', { type: 'warn' }); return; } saveCCFromEditor(); } }, ic('bookmark', 'sm'), 'Save current as CC'))),
        UI.chips([{ value: 'all', label: 'All' }, { value: 'official', label: 'Official CC' }, { value: 'mine', label: 'Mine' }, { value: 'ready', label: 'Ready offline' }, { value: 'fav', label: 'Favorites' }, { value: 'am', label: 'AM XML' }], cat, (v) => { cat = v; render(); }, { style: 'padding:8px 16px 10px' }),
        listEl), Shell.bottomNav(''));
    async function render() {
      listEl.innerHTML = '';
      const { builtin, user, all } = await listCC();
      let list = all.filter(cc => {
        if (cat === 'official') return cc.builtin;
        if (cat === 'mine') return !cc.builtin;
        if (cat === 'fav') return isFav('cc', cc.id);
        if (cat === 'ready') return (cc.requires || ccRequires(cc.fx)).every(pk => packUsable(pk));
        if (cat === 'am') return !!(cc.report && cc.report.source);
        return true;
      });
      if (query) list = list.filter(cc => (cc.name + ' ' + (cc.desc || '') + ' ' + (cc.fx || []).map(f => (Cat.EFFECTS[f.id] || {}).name || f.id).join(' ')).toLowerCase().includes(query));
      list.sort((a, b) => { const fa = isFav('cc', a.id) ? 1 : 0, fb = isFav('cc', b.id) ? 1 : 0; return fb - fa || ((b.builtin ? 1 : 0) - (a.builtin ? 1 : 0)); });
      if (!list.length) { listEl.appendChild(UI.empty('layers', cat === 'mine' ? 'No saved CCs yet. Select a clip with effects in the editor and tap “Save current as CC”, or import an XML file.' : 'No CC matches here.', h('button', { class: 'btn primary', onclick: () => runImportCCFlow().then(render) }, ic('upload'), 'Import XML'))); return; }
      list.forEach(cc => listEl.appendChild(ccCard(cc, mode, render)));
      listEl.appendChild(h('div', { class: 't-cap muted', style: 'text-align:center;padding:8px 0', text: 'Alight Motion XML import is best-effort: unsupported effects, paid plugins, custom fonts and media inside the XML are listed in the import report.' }));
    }
    CCUI.refresh = render;
    return { el, mount() { mode = Nav.stack.some(s => s.name === 'editor') ? 'editor' : 'pick'; heroSub.textContent = mode === 'editor' ? 'Tap Apply to use a CC on the selected layer or all main clips.' : 'Pre-made CC looks + import Alight Motion XML. Open a project in the editor to apply directly.'; render(); }, unmount() { if (CCUI.refresh === render) CCUI.refresh = null; } };
  });

  /* ---------- Export project/preset as own XML ---------- */
  async function exportProjectXML(p) {
    const clean = JSON.stringify(p, (k, v) => (k.startsWith('_') ? undefined : v));
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<memixml version="3" type="project" name="${String(p.name || 'Project').replace(/[<>&"]/g, '')}">\n<project><![CDATA[${clean.replace(/]]>/g, ']]]]><![CDATA[>')}]]></project>\n</memixml>\n`;
    const blob = new Blob([xml], { type: 'application/xml' });
    await Shell.shareBlob(blob, Crea.safeName(p.name) + '.xml', p.name || 'Project');
  }

  async function ccSheet() {
    const sel = Ed.layer(), isVis = sel && M.isVisual(sel);
    const sh = UI.sheet({ title: 'Apply CC / XML', body: h('div', { class: 'col', style: 'gap:10px' }) });
    const body = sh.body;
    const refresh = async () => {
      body.innerHTML = '';
      const { all } = await listCC();
      body.append(
        h('div', { class: 't-cap muted', text: isVis ? 'Apply a CC to the selected layer, or to all main clips.' : 'Apply a CC to all clips in this project. Selected layer: none.' }),
        h('div', { class: 'row', style: 'flex-wrap:wrap' },
          h('button', { class: 'btn primary sm', onclick: async () => { sh.close(); const r = await runImportCCFlow(); if (r && Ed.p) Ed.timeline && Ed.timeline.render(); } }, ic('upload', 'sm'), 'Import XML / CC'),
          h('button', { class: 'btn secondary sm', onclick: () => { sh.close(); saveCCFromEditor(); } }, ic('bookmark', 'sm'), 'Save current as CC'),
          h('button', { class: 'btn ghost sm', onclick: () => { sh.close(); Nav.go('cc'); } }, 'Open CC Library')));
      const allTargetsBtn = h('button', { class: 'btn secondary sm', onclick: () => { applyTarget = 'all'; refresh(); } }, 'All main clips');
      const selTargetBtn = h('button', { class: 'btn secondary sm', onclick: () => { applyTarget = 'selected'; refresh(); } }, 'Selected layer only');
      let applyTarget = isVis ? 'selected' : 'all';
      body.appendChild(h('div', { class: 'row', style: 'flex-wrap:wrap' }, applyTarget === 'selected' ? selTargetBtn : allTargetsBtn, h('span', { class: 'badge accent' }, applyTarget === 'selected' ? 'Selected layer' : 'All main clips')));
      if (applyTarget === 'all') body.querySelector('.row:last-child').replaceChildren(h('button', { class: 'btn secondary sm', onclick: () => { applyTarget = 'all'; refresh(); } }, 'All main clips'), isVis ? h('button', { class: 'btn ghost sm', onclick: () => { applyTarget = 'selected'; refresh(); } }, 'Only selected layer') : null, h('span', { class: 'badge accent' }, 'All main clips'));
      else body.querySelector('.row:last-child').replaceChildren(h('button', { class: 'btn ghost sm', onclick: () => { applyTarget = 'all'; refresh(); } }, 'All main clips'), h('button', { class: 'btn secondary sm', onclick: () => { applyTarget = 'selected'; refresh(); } }, 'Only selected layer'), h('span', { class: 'badge accent' }, 'Selected layer'));
      const wrap = h('div', { class: 'col', style: 'gap:8px' });
      all.forEach(cc => {
        const missing = (cc.requires || ccRequires(cc.fx)).filter(pk => !packUsable(pk));
        wrap.appendChild(h('button', { class: 'li', style: 'width:100%;text-align:left', onclick: async () => {
          const ok = await ensureCCPacks(cc); if (!ok.ok) return;
          Ed.edit(() => {
            const targets = applyTarget === 'selected' && isVis ? [sel] : Ed.p.main.filter(l => M.isVisual(l));
            applyCCObject(Ed.p, cc, { targets: targets.length ? targets : undefined, addOverlays: false });
          }, { structure: true, toolbar: true });
          Ed.timeline && Ed.timeline.render(); Ed.renderToolbar();
          UI.toast('CC applied: ' + cc.name + (cc.report && cc.report.unsupported && cc.report.unsupported.length ? ' (some AM effects skipped — see CC Info)' : ''), { type: 'ok', ms: 2200 });
          sh.close();
        } }, h('div', { class: 'li-ic' }, ic(cc.builtin ? 'sparkles' : 'layers', 'sm')), h('div', { class: 'grow', style: 'min-width:0' }, h('div', { class: 'li-t ell', text: cc.name }), h('div', { class: 'li-s ell', text: (cc.fx || []).length + ' effects · ' + (missing.length ? 'Needs pack: ' + missing.map(pk => (packById(pk) || {}).name || pk).join(', ') : 'Ready offline') })), ic('chevr', 'sm')));
      });
      if (!all.length) wrap.appendChild(UI.empty('layers', 'No CC presets yet.'));
      body.appendChild(wrap);
    };
    await refresh();
  }

  /* =================================================================
     STORE — downloadable effect / filter / font / sticker packs
     ================================================================= */
  Nav.register('packs', () => {
    let cat = 'all', query = '';
    const listEl = h('div', { class: 'col', style: 'gap:10px;padding:8px 16px 24px' });
    const storageEl = h('div', { class: 'card', style: 'margin:6px 16px 4px;padding:12px 14px;font-size:13px' });
    const search = h('input', { class: 'input', type: 'search', placeholder: 'Search effects, filters or packs…', 'aria-label': 'Search store', oninput: U.debounce(() => { query = search.value.trim().toLowerCase(); render(); }, 120) });
    const el = h('div', null,
      h('div', { class: 'topbar' }, h('button', { class: 'ibtn', 'aria-label': 'Back', onclick: () => Nav.back() }, ic('back')), h('div', { class: 'title', text: 'Effect & Filter Store' }),
        h('button', { class: 'ibtn', 'aria-label': 'Refresh', onclick: () => render() }, ic('refresh'))),
      h('div', { class: 'scroll' },
        h('div', { class: 'v3-hero' }, h('div', { class: 'ic-wrap' }, ic('download', 'sm')), h('div', { class: 'grow' }, h('h3', { text: 'Download only what you need' }), h('p', { text: 'Keep the app light. Download Alight Motion & CapCut style effect packs once, use them offline, delete anytime to free storage.' }))),
        storageEl,
        h('div', { class: 'pad', style: 'padding-bottom:4px' }, search),
        UI.chips([{ value: 'all', label: 'All' }, { value: 'installed', label: 'Installed' }, { value: 'alight', label: 'Alight Motion' }, { value: 'capcut', label: 'CapCut' }, { value: 'fonts', label: 'Fonts' }, { value: 'stickers', label: 'Stickers' }, { value: 'cc', label: 'CC' }, { value: 'fav', label: 'Favorites' }], cat, (v) => { cat = v; render(); }, { style: 'padding:8px 16px 10px' }),
        listEl), Shell.bottomNav(''));
    async function render() {
      listEl.innerHTML = '';
      const st = await packStorage();
      storageEl.innerHTML = '';
      U.append(storageEl, [h('div', { class: 'row' }, h('span', { class: 'grow muted', text: 'Downloaded packs' }), h('b', { text: st.count + ' · ' + U.bytes(st.total) })),
        h('div', { class: 'row', style: 'margin-top:6px' }, h('span', { class: 'grow muted', text: 'App edition' }), h('span', { class: 'badge accent' }, BRAND)),
        h('div', { class: 'row', style: 'margin-top:6px' }, h('span', { class: 'grow muted', text: 'Pack files' }), h('span', { text: 'Verified · offline ready' }))]);
      let list = PACKS.filter(p => LITE ? p.lite : true);
      if (cat === 'installed') list = list.filter(p => isInstalled(p.id));
      else if (cat === 'alight') list = list.filter(p => p.cat === 'Alight Motion');
      else if (cat === 'capcut') list = list.filter(p => p.cat === 'CapCut');
      else if (cat === 'fonts') list = list.filter(p => p.id === 'fonts_extra');
      else if (cat === 'stickers') list = list.filter(p => p.id === 'stickers_extra');
      else if (cat === 'cc') list = list.filter(p => p.id === 'cc_pack');
      else if (cat === 'fav') list = list.filter(p => isFav('pack', p.id));
      if (query) list = list.filter(p => (p.name + ' ' + p.desc + ' ' + p.cat).toLowerCase().includes(query) || Object.keys(FX_PACK).filter(k => FX_PACK[k] === p.id).some(k => (Cat.EFFECTS[k] || {}).name.toLowerCase().includes(query)));
      if (!list.length) listEl.appendChild(UI.empty('download', cat === 'installed' ? 'No packs downloaded yet. Browse Alight Motion / CapCut packs and download the ones you need.' : LITE ? 'No pack matches here. MemiCut Lite includes the light packs; heavy AM & CapCut packs are in Memi Motion.' : 'No pack matches this search.'));
      list.sort((a, b) => (isInstalled(b.id) ? 1 : 0) - (isInstalled(a.id) ? 1 : 0) || (isFav('pack', b.id) ? 1 : 0) - (isFav('pack', a.id) ? 1 : 0));
      list.forEach(p => {
        const inst = isInstalled(p.id);
        const effIds = Object.keys(FX_PACK).filter(k => FX_PACK[k] === p.id);
        const fltIds = Object.keys(FILTER_PACK).filter(k => FILTER_PACK[k] === p.id);
        const fav = h('button', { class: 'ibtn sm' + (isFav('pack', p.id) ? ' on' : ''), 'aria-label': 'Favorite pack', onclick: (e) => { e.stopPropagation(); toggleFav('pack', p.id); fav.classList.toggle('on', isFav('pack', p.id)); } }, ic('star', 'sm'));
        const installBtn = inst
          ? h('button', { class: 'btn secondary sm', onclick: async (e) => { e.stopPropagation(); if (await UI.confirm('Delete “' + p.name + '”?', 'You can download it again anytime. Projects using its effects still open, but those effects need the pack to render.', 'Delete pack', true)) { await removePack(p.id); UI.toast('Pack deleted — storage freed', { type: 'ok' }); render(); } } }, ic('trash', 'sm'), 'Delete')
          : h('button', { class: 'btn primary sm', onclick: async (e) => { e.stopPropagation(); const b = Shell.busy('Downloading ' + p.name, { progress: true }); try { const r = await installPack(p.id, (f, txt) => b.set(f, txt)); b.close(); UI.toast(p.name + ' installed ✓ (' + U.bytes(r.size) + ')', { type: 'ok', ms: 2200 }); render(); } catch (err) { b.close(); UI.alert('Download failed', err.message || 'Could not install pack.', 'alert', 'err'); } } }, ic('download', 'sm'), 'Download');
        const names = effIds.map(k => (Cat.EFFECTS[k] || {}).name).filter(Boolean).concat(fltIds.map(k => 'Filter: ' + (Cat.FILTERS[k] || {}).name));
        const card = h('div', { class: 'pack-card' },
          h('div', { class: 'p-ic' }, ic(p.icon || 'download', 'sm')),
          h('div', { class: 'grow', style: 'min-width:0' },
            h('div', { class: 'row', style: 'gap:6px' }, h('div', { class: 'p-t grow ell', text: p.name }), inst ? h('span', { class: 'badge ok' }, 'Installed') : null, fav),
            h('div', { class: 'p-s', text: p.desc }),
            h('div', { class: 'p-meta' }, h('span', { class: 'badge dim' }, p.cat), h('span', { class: 'badge dim' }, U.bytes(p.size) + ' download'), names.length ? h('span', { class: 'badge accent' }, names.length + ' items') : null),
            names.length ? h('div', { class: 't-cap muted', style: 'margin-top:6px;line-height:17px', text: names.slice(0, 6).join(' · ') + (names.length > 6 ? ' …' : '') }) : null,
            h('div', { class: 'p-act' }, installBtn,
              effIds.length || fltIds.length ? h('button', { class: 'btn ghost sm', onclick: (e) => { e.stopPropagation(); showPackItems(p, effIds, fltIds); } }, ic('list', 'sm'), 'View items') : null,
              inst ? h('button', { class: 'btn ghost sm', onclick: (e) => { e.stopPropagation(); if ((p.id === 'fonts_extra' || p.id === 'stickers_extra') && !Ed.p) { Nav.go('packs'); UI.toast('Pack installed — use it in the editor.', { ms: 1600 }); return; } if (effIds.length) { if (!Ed.p) { UI.toast('Open a project to use these effects.', { type: 'warn' }); return; } Ed.P.effects('added'); } else Nav.go('editor'); } }, effIds.length ? 'Use effects' : 'Use pack') : null)));
        listEl.appendChild(card);
      });
      if (cat === 'installed' && !LITE) listEl.appendChild(h('div', { class: 't-cap muted', style: 'text-align:center;padding:8px 0', text: 'All installed packs work fully offline. Deleting a pack frees its storage instantly.' }));
    }
    function showPackItems(p, effIds, fltIds) {
      const body = h('div', { class: 'col', style: 'gap:8px' }, h('div', { class: 't-cap muted', text: p.desc }));
      const list = h('div', { class: 'card list' });
      effIds.forEach(id => { const d = Cat.EFFECTS[id]; list.appendChild(h('div', { class: 'li' }, h('div', { class: 'li-ic' }, ic(d.icon || 'effects', 'sm')), h('div', { class: 'grow' }, h('div', { class: 'li-t', text: d.name }), h('div', { class: 'li-s', text: d.desc || 'Effect' })))); });
      fltIds.forEach(id => { const d = Cat.FILTERS[id]; list.appendChild(h('div', { class: 'li' }, h('div', { class: 'li-ic' }, ic('palette', 'sm')), h('div', { class: 'grow' }, h('div', { class: 'li-t', text: d.name + ' (Filter)' }), h('div', { class: 'li-s', text: 'Colour filter' })))); });
      if (!effIds.length && !fltIds.length) list.appendChild(h('div', { class: 'li' }, h('div', { class: 'grow li-s', text: p.id === 'fonts_extra' ? '8 creator fonts · download once to use offline' : p.id === 'stickers_extra' ? '60 extra anime / recap stickers' : 'CC library presets & AM XML import presets' })));
      body.appendChild(list);
      UI.sheet({ title: p.name, body });
    }
    return { el, mount() { render(); } };
  });

  /* =================================================================
     QUICK STYLES — one-tap presets (Lite friendly, also in Full)
     ================================================================= */
  const QUICK_STYLES = [
    { id: 'q_anime', name: 'Anime Edit', icon: 'sparkles', desc: 'Punch zoom, vivid anime colour, flash cuts and a soft glow — classic anime recap.', filter: 'flt_vivid', fx: [['fx_zoom_punch', { amount: 118, duration: 0.24, trigger: 'once' }], ['fx_ins_slow_zoom', { strength: 14, direction: 'in', curve: 'smooth' }], ['fx_glow', { radius: 12, intensity: 35, threshold: 62, tint: '#BFDBFE' }]], trans: 'tr_flash' },
    { id: 'q_manhwa', name: 'Manhwa Recap', icon: 'book', desc: 'Cinematic slow push-in, moody film grade and vignette — clean recap look.', filter: 'flt_moody', fx: [['fx_ins_slow_zoom', { strength: 20, direction: 'in', curve: 'smooth' }], ['fx_ins_film', { grain: 16, flicker: 8, vignette: 34, speed: 6 }]], trans: 'tr_crossfade' },
    { id: 'q_explain', name: 'Manhwa Explain', icon: 'captions', desc: 'Narration-friendly look: clean cinematic grade, gentle push-in and soft glow — made for manhwa explanation videos.', filter: 'flt_cinematic', fx: [['fx_ins_slow_zoom', { strength: 16, direction: 'in', curve: 'smooth' }], ['fx_glow', { radius: 10, intensity: 22, threshold: 66, tint: '#E2E8F0' }]], trans: 'tr_crossfade' },
    { id: 'q_hook', name: 'Hook Intro', icon: 'zap', desc: 'Zoom punch, flash and bright vivid colour so the first 3 seconds grab attention.', filter: 'flt_vivid', fx: [['fx_zoom_punch', { amount: 130, duration: 0.25, trigger: 'once' }], ['fx_flash', { color: '#FFFFFF', amount: 75, duration: 0.18, trigger: 'once' }], ['fx_ins_zoom', { strength: 12, interval: 1.0, ease: 'punch' }]], trans: 'tr_flash' },
    { id: 'q_suspense', name: 'Suspense', icon: 'eye', desc: 'Gentle tremble, slow zoom and dark vignette for tense story moments.', filter: 'flt_moody', fx: [['fx_ins_tremble', { intensity: 5, speed: 9, rotation: 0.4 }], ['fx_ins_slow_zoom', { strength: 24, direction: 'in', curve: 'linear' }], ['fx_vignette', { amount: 52, softness: 42 }]], trans: 'tr_dip_black' },
  ];
  function applyQuickStyle(styleId, p) {
    const st = QUICK_STYLES.find(s => s.id === styleId); if (!st || !p) return 0;
    const targets = p.main.filter(l => M.isVisual(l));
    let n = 0;
    targets.forEach(l => {
      if (l.type === 'video' || l.type === 'image' || l.type === 'placeholder') { l.color.filter = st.filter; l.color.fi = 1; }
      st.fx.forEach(([id, prm]) => {
        if (!Cat.EFFECTS[id]) return;
        const ex = (l.fx || []).find(f => f.id === id);
        if (ex) Object.assign(ex.p, prm); else { const nf = M.newFx(id); Object.assign(nf.p, prm || {}); l.fx = l.fx || []; l.fx.push(nf); }
      });
      n++;
    });
    for (let i = 0; i < p.main.length - 1; i++) { if (!p.main[i].tnext) p.main[i].tnext = { id: st.trans, dur: st.trans === 'tr_flash' ? 0.16 : 0.35 }; }
    return n;
  }
  Nav.register('quickstyle', () => {
    const body = h('div', { class: 'scroll' });
    const el = h('div', null, UI.topbar('Quick Styles'), body, Shell.bottomNav(''));
    const render = () => {
      body.innerHTML = '';
      body.append(h('div', { class: 'v3-hero' }, h('div', { class: 'ic-wrap' }, ic('sparkles', 'sm')), h('div', { class: 'grow' }, h('h3', { text: 'One-tap styles' }), h('p', { text: LITE ? 'Made for manhwa recap & explanation videos — one-tap grade, zoom, film and transitions. Also works in Memi Motion.' : 'One-tap looks for recap, anime and suspense edits — works with light bundled effects.' }))));
      QUICK_STYLES.forEach(st => {
        async function applyOrPick() {
          if (Ed.p) { Ed.edit(() => { applyQuickStyle(st.id, Ed.p); }, { structure: true, toolbar: true }); Ed.timeline && Ed.timeline.render(); Ed.renderToolbar(); UI.toast(st.name + ' applied to ' + (Ed.p.name || 'project'), { type: 'ok' }); if (!Nav.current() || Nav.current().name !== 'editor') setTimeout(() => { if (Ed.p) Nav.go('editor', { id: Ed.p.id }); }, 80); return; }
          const list = await Projects.list();
          if (!list.length) { UI.toast('Create a project first, or open a project then apply Quick Styles from the editor.', { type: 'warn', ms: 2600 }); return; }
          const sh = UI.sheet({ title: st.name + ' — choose project', body: h('div', { class: 'col', style: 'gap:0;margin:0 -16px' }) });
          list.slice(0, 30).forEach(e => sh.body.appendChild(h('button', { class: 'li', style: 'width:100%;text-align:left', onclick: async () => { sh.close(); const p = await Projects.load(e.id); if (!p) return; applyQuickStyle(st.id, p); await Projects.save(p, { touch: true }); Session.p = null; Nav.go('editor', { id: p.id }); UI.toast(st.name + ' applied', { type: 'ok' }); } }, h('div', { class: 'li-ic' }, ic('film', 'sm')), h('div', { class: 'grow' }, h('div', { class: 'li-t ell', text: e.name }), h('div', { class: 'li-s', text: U.dur(e.dur) + ' · ' + (e.layers || 0) + ' layers' })), ic('chevr', 'sm'))));
        }
        const metaRow = h('div', { class: 'p-meta' },
          h('span', { class: 'badge accent' }, (Cat.FILTERS[st.filter] || {}).name + ' filter'),
          ...st.fx.map(([id]) => h('span', { class: 'badge dim' }, (Cat.EFFECTS[id] || {}).name)),
          h('span', { class: 'badge dim' }, (Cat.TRANSITIONS[st.trans] || {}).name + ' transitions'));
        const actRow = h('div', { class: 'p-act' },
          h('button', { class: 'btn primary sm', onclick: applyOrPick }, 'Apply style'),
          h('button', { class: 'btn secondary sm', onclick: applyOrPick }, 'Apply in editor'));
        const growBox = h('div', { class: 'grow' }, h('div', { class: 'p-t', text: st.name }), h('div', { class: 'p-s', text: st.desc }), metaRow, actRow);
        const card = h('div', { class: 'pack-card', style: 'margin:10px 16px 0' }, h('div', { class: 'p-ic' }, ic(st.icon, 'sm')), growBox);
        body.appendChild(card);
      });
      body.appendChild(h('div', { style: 'height:24px' }));
    };
    return { el, mount: render };
  });

  /* =================================================================
     AUTO SCENE DETECTION / SMART CUT (offline)
     ================================================================= */
  function seekVideoFrame(v, t) {
    return new Promise(res => {
      let done = false; const fin = () => { if (done) return; done = true; res(); };
      const onSeek = () => { if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(() => fin()); else setTimeout(fin, 30); };
      v.addEventListener('seeked', onSeek, { once: true });
      try { if (typeof v.fastSeek === 'function' && Math.abs(t - (v.currentTime || 0)) > 3) v.fastSeek(Math.max(0, Math.min(t, (v.duration || 0) - 0.02))); else v.currentTime = Math.max(0, Math.min(t, (v.duration || 0) - 0.02)); } catch (e) { fin(); }
      setTimeout(fin, 550);
    });
  }
  async function detectScenes(hash, opts = {}) {
    const meta = await Media.get(hash); if (!meta || meta.kind !== 'video') throw new Error('Choose a video file first.');
    const url = await Media.url(hash); if (!url) throw new Error('Video file missing.');
    const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = url;
    await new Promise((res, rej) => { v.onloadeddata = res; v.onerror = () => rej(new Error('Could not load this video.')); setTimeout(res, 6000); });
    const dur = meta.dur || v.duration || 0; if (!dur || !isFinite(dur)) { v.removeAttribute('src'); throw new Error('Could not read video length.'); }
    const threshold = opts.threshold === undefined ? 0.26 : opts.threshold, minGap = opts.minGap || 1.2;
    const interval = Math.min(2.0, Math.max(0.4, dur / 70));
    const times = []; for (let t = 0.05; t < dur - 0.1; t += interval) times.push(t);
    if (times.length < 2) times.push(Math.max(0.1, dur - 0.1));
    const c = U.canvas(48, 27), x = c.getContext('2d', { willReadFrequently: true });
    let prev = null; const diffs = [], cuts = [];
    for (let i = 0; i < times.length; i++) {
      if (opts.onProgress) opts.onProgress(i / times.length, 'Scanning frame ' + (i + 1) + ' / ' + times.length);
      if (opts.signal && opts.signal.aborted) { v.removeAttribute('src'); throw new DOMException('Aborted', 'AbortError'); }
      await seekVideoFrame(v, times[i]);
      try { x.drawImage(v, 0, 0, 48, 27); } catch (e) { }
      let data; try { data = x.getImageData(0, 0, 48, 27).data; } catch (e) { data = new Uint8ClampedArray(48 * 27 * 4); }
      // 4x4x4 colour histogram + mean pixel difference
      const hist = new Float32Array(64); let mr = 0, mg = 0, mb = 0;
      for (let p = 0; p < data.length; p += 4) { const r = data[p] >> 6, g = data[p + 1] >> 6, b = data[p + 2] >> 6; hist[(r << 4) | (g << 2) | b]++; mr += data[p]; mg += data[p + 1]; mb += data[p + 2]; }
      const n = 48 * 27; for (let k = 0; k < 64; k++) hist[k] /= n; mr /= n * 255; mg /= n * 255; mb /= n * 255;
      let score = 0;
      if (prev) {
        let hd = 0; for (let k = 0; k < 64; k++) hd += Math.abs(hist[k] - prev.hist[k]);
        const meanD = Math.sqrt((mr - prev.mr) ** 2 + (mg - prev.mg) ** 2 + (mb - prev.mb) ** 2);
        score = hd * 0.75 + meanD * 1.6;
      }
      diffs.push({ t: times[i], score });
      prev = { hist, mr, mg, mb };
    }
    v.removeAttribute('src'); try { v.load(); } catch (e) { }
    for (let i = 1; i < diffs.length; i++) {
      const d = diffs[i], prevD = diffs[i - 1], nextD = diffs[i + 1];
      const localPeak = d.score >= (prevD ? prevD.score : 0) * 0.9 && (!nextD || d.score >= nextD.score * 0.9 || d.score > threshold * 1.8);
      if (d.score >= threshold && localPeak) { if (!cuts.length || d.t - cuts[cuts.length - 1] >= minGap) cuts.push(d.t); else if (d.score > (diffs.find(q => Math.abs(q.t - cuts[cuts.length - 1]) < 0.05) || d).score) cuts[cuts.length - 1] = d.t; }
    }
    const segments = []; let last = 0;
    cuts.filter(t => t > 0.4 && t < dur - 0.4).forEach(t => { if (t - last > 0.5) { segments.push([last, t]); last = t; } });
    if (dur - last > 0.3) segments.push([last, dur]);
    return { meta, dur, segments, cuts, times, diffs };
  }
  Nav.register('scenecut', () => {
    let hash = null, result = null, threshold = 0.26, minGap = 1.2, busyCtl = null;
    const body = h('div', { class: 'scroll' });
    const el = h('div', null, UI.topbar('Smart Scene Cut'), body, Shell.bottomNav(''));
    const render = () => {
      body.innerHTML = '';
      const meta = hash ? Media.cached(hash) : null;
      body.append(h('div', { class: 'v3-hero' }, h('div', { class: 'ic-wrap' }, ic('scissors', 'sm')), h('div', { class: 'grow' }, h('h3', { text: 'Auto Scene Detection' }), h('p', { text: 'Find scene changes in an anime episode or any video and turn them into separate clips automatically — offline, no upload.' }))));
      const pick = h('button', { class: 'btn primary block', onclick: async () => { const fs = await U.pickFiles('video/*', false); if (!fs.length) return; const b = Shell.busy('Importing video…', { progress: true }); try { const m = await Media.importFile(fs[0]); b.close(); hash = m.hash; result = null; render(); } catch (e) { b.close(); UI.alert('Import failed', e.message, 'alert', 'err'); } } }, ic('video', 'sm'), meta ? 'Change video · ' + meta.name.slice(0, 26) : 'Choose a video');
      const wrap = h('div', { class: 'col', style: 'gap:12px;padding:12px 16px 24px' }, pick);
      if (meta) {
        wrap.append(
          h('div', { class: 'card', style: 'padding:12px 14px;font-size:13px' }, h('div', { class: 'row' }, h('span', { class: 'grow muted', text: 'Video' }), h('b', { text: meta.w + '×' + meta.h + ' · ' + U.dur(meta.dur) })),
            h('div', { class: 'row', style: 'margin-top:6px' }, h('span', { class: 'grow muted', text: 'Scanned at' }), h('span', { text: 'every ' + Math.min(2.0, Math.max(0.4, meta.dur / 70)).toFixed(2) + 's (offline)' }))),
          UI.slider({ name: 'Scene sensitivity', min: 12, max: 55, value: Math.round(threshold * 100), unit: '%', onInput: (v) => { threshold = v / 100; } }),
          UI.slider({ name: 'Minimum scene length', min: 0.5, max: 4, step: 0.1, value: minGap, unit: 's', onInput: (v) => { minGap = v; } }),
          h('div', { class: 't-cap muted', text: 'Higher sensitivity finds more cuts. Lower it if one scene gets split too much.' }),
          h('button', { class: 'btn primary block', onclick: analyze }, ic('search', 'sm'), result ? 'Detect scenes again' : 'Detect scenes'),
        );
        if (result) {
          wrap.append(
            h('div', { class: 'row' }, h('span', { class: 'badge accent' }, result.segments.length + ' scenes detected'), h('span', { class: 't-cap muted', text: result.cuts.length + ' cuts found' })),
            h('div', { class: 'step-list' }, result.segments.slice(0, 40).map((s, i) => h('div', { class: 'step-row' }, h('div', { class: 'li-ic' }, ic('scissors', 'sm')), h('div', { class: 'grow' }, h('div', { class: 'li-t', text: 'Scene ' + (i + 1) }), h('div', { class: 'li-s', text: U.dur(s[0]) + ' → ' + U.dur(s[1]) + ' · ' + (s[1] - s[0]).toFixed(1) + 's' }))))),
            h('button', { class: 'btn primary block', onclick: createFromSegments }, ic('plus', 'sm'), 'Create new project from ' + result.segments.length + ' clips'),
            Ed.p ? h('button', { class: 'btn secondary block', onclick: splitCurrentProject }, ic('split', 'sm'), 'Split the selected clip in current project at these cuts') : null,
          );
        }
      }
      wrap.appendChild(h('div', { class: 't-cap muted', text: 'Tip: Scene detection works best on hard cuts. Fast motion or flashes can be lowered with the sensitivity slider.' }));
      body.appendChild(wrap);
    };
    async function analyze() {
      if (!hash) return;
      const b = Shell.busy('Detecting scenes…', { progress: true, text: 'Reading video…', onCancel: () => { if (busyCtl) busyCtl.abort(); } });
      busyCtl = new AbortController();
      try { result = await detectScenes(hash, { threshold, minGap, signal: busyCtl.signal, onProgress: (f, txt) => b.set(Math.max(0.05, f), txt) }); b.close(); render(); UI.toast(result.cuts.length + ' scene cuts found', { type: 'ok' }); }
      catch (e) { b.close(); if (e && e.name === 'AbortError') return; UI.alert('Detection failed', e.message || 'Could not scan this video.', 'alert', 'err'); }
      finally { busyCtl = null; }
    }
    async function createFromSegments() {
      if (!result) return;
      const meta = result.meta, p = M.newProject({ ratio: meta.w >= meta.h ? '16:9' : '9:16', res: Math.min(1080, Math.max(480, Math.round(Math.min(meta.w, meta.h) / 2) * 2)) });
      p.width = meta.w; p.height = meta.h; p.fps = Cat.FPS.includes(Math.round(meta.fps || 30)) ? Math.round(meta.fps || 30) : 30; p.name = (meta.name || 'Video').replace(/\.[^.]+$/, '').slice(0, 34) + ' — Scenes';
      p.main = result.segments.map((s, i) => { const l = M.newLayer(p, 'video', { media: hash, srcDur: s[1] - s[0], start: 0, name: 'Scene ' + (i + 1) }); l.srcIn = s[0]; l.srcDur = s[1] - s[0]; l.dur = s[1] - s[0]; l.fit = 'fill'; return l; });
      M.layoutMain(p); p.updatedAt = Date.now();
      const b = Shell.busy('Building scene clips…'); try { await Projects.save(p); p.id = p.id; b.close(); Session.p = null; Nav.go('editor', { id: p.id }); UI.toast(result.segments.length + ' scene clips created', { type: 'ok' }); } catch (e) { b.close(); UI.alert('Could not create project', e.message, 'alert', 'err'); }
    }
    function splitCurrentProject() {
      if (!Ed.p || !result) return;
      const t0 = Player.time();
      const l = Ed.layer() || Ed.p.main.find(x => x.type === 'video');
      if (!l || l.type !== 'video') { UI.toast('Select a video clip in the editor first.', { type: 'warn' }); return; }
      let n = 0;
      Ed.edit(() => {
        const cuts = result.cuts.map(c => l.start + (c - (l.srcIn || 0))).filter(t => t > l.start + 0.25 && t < l.start + l.dur - 0.25);
        // split from last to first while the layer exists
        cuts.sort((a, b) => b - a).forEach(t => { const f = M.find(Ed.p, l.id); if (f && M.split(Ed.p, l.id, t)) n++; });
      }, { structure: true });
      UI.toast(n ? n + ' cuts applied to current project' : 'No cuts fall inside the selected clip.', { type: n ? 'ok' : 'warn' });
    }
    return { el, mount: render };
  });

  /* =================================================================
     PROJECT COVER / THUMBNAIL PICKER + AI THUMBNAIL MAKER (both editions)
     ================================================================= */
  async function setProjectCover(projectId, dataUrl) {
    if (!projectId) return false;
    const idx = await DB.get('lib', 'pidx:' + projectId);
    if (!idx) return false;
    await DB.put('lib', 'cover:' + projectId, dataUrl);
    idx.thumb = dataUrl; await DB.put('lib', 'pidx:' + projectId, idx);
    try { Projects.emit && Projects.emit('change', projectId); } catch (e) { }
    return true;
  }
  async function pickProjectForCover(dataUrl) {
    const list = await Projects.list();
    if (!list.length) { UI.toast('No projects yet — create a project first.', { type: 'warn' }); return; }
    const sh = UI.sheet({ title: 'Set as project cover', body: h('div', { class: 'col', style: 'gap:0;margin:0 -16px' }) });
    list.slice(0, 30).forEach(e => sh.body.appendChild(h('button', { class: 'li', style: 'width:100%;text-align:left', onclick: async () => { sh.close(); if (await setProjectCover(e.id, dataUrl)) UI.toast('Cover set for ' + e.name, { type: 'ok' }); } }, h('div', { class: 'li-ic' }, ic('image', 'sm')), h('div', { class: 'grow', style: 'min-width:0' }, h('div', { class: 'li-t ell', text: e.name }), h('div', { class: 'li-s', text: U.dur(e.dur) + ' · ' + (e.layers || 0) + ' layers' })), ic('chevr', 'sm'))));
  }
  function canvasDataURL(canvas, type = 'image/jpeg', q = 0.82) { try { return canvas.toDataURL(type, q); } catch (e) { return null; } }
  async function openCoverPicker() {
    const p = Ed.p; if (!p) return;
    const sheet = UI.sheet({ title: 'Cover / Thumbnail', body: h('div', { class: 'col', style: 'gap:10px' }) });
    const body = sheet.body;
    body.append(
      h('div', { class: 't-cap muted', text: 'Pick the cover shown in Projects and used as the thumbnail of “' + p.name + '”.' }),
      h('button', { class: 'btn primary block', onclick: async () => {
        const b = Shell.busy('Capturing frame…'); try { const blob = await Exporter.framePng(p, Player.time()); const url = await blobToDataUrl(blob); if (await setProjectCover(p.id, url)) { UI.toast('Cover captured from current frame ✓', { type: 'ok' }); sheet.close(); } } catch (e) { UI.alert('Capture failed', e.message, 'alert', 'err'); } finally { b.close(); }
      } }, ic('image', 'sm'), 'Use current frame as cover'),
      h('button', { class: 'btn secondary block', onclick: async () => {
        const fs = await U.pickFiles('image/*', false); if (!fs.length) return;
        try { const url = await blobToDataUrl(fs[0]); if (await setProjectCover(p.id, url)) { UI.toast('Cover image set ✓', { type: 'ok' }); sheet.close(); } } catch (e) { UI.toast('Could not read image', { type: 'err' }); }
      } }, ic('upload', 'sm'), 'Choose image from gallery'),
      h('button', { class: 'btn secondary block', onclick: () => { sheet.close(); Nav.go('thumb', { projectId: p.id }); } }, ic('sparkles', 'sm'), 'AI Thumbnail Maker (prompt + Gemini)'),
      h('button', { class: 'btn ghost block', onclick: () => { sheet.close(); Nav.go('photo'); } }, ic('brush', 'sm'), 'Open Photo Editor'),
      p.cover ? h('div', { class: 't-cap muted', text: 'Tip: a custom cover is kept even when you keep editing your project.' }) : null);
    try {
      const cur = await DB.get('lib', 'cover:' + p.id);
      if (cur) { const img = h('img', { src: cur, alt: 'Current cover', style: 'width:100%;border-radius:12px;margin-top:4px' }); body.appendChild(img); const rm = h('button', { class: 'btn ghost sm', onclick: async () => { await DB.del('lib', 'cover:' + p.id); UI.toast('Custom cover removed', { type: 'ok' }); sheet.close(); } }, ic('trash', 'sm'), 'Remove custom cover'); body.appendChild(rm); }
    } catch (e) { }
  }
  function blobToDataUrl(blob) { return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(new Error('read failed')); r.readAsDataURL(blob); }); }

  const THUMB_BRANDS = [
    ['ChatGPT', '#10A37F'], ['Gemini', '#3B82F6'], ['CapCut', '#111111'], ['Alight Motion', '#7C3AED'], ['InShot', '#F43F5E'], ['YouTube', '#FF0000'],
    ['Instagram', '#E1306C'], ['Canva', '#00C4CC'], ['PicsArt', '#C209C1'], ['PixelLab', '#F59E0B'], ['Wink', '#EC4899'], ['Zomato', '#E23744'], ['Swiggy', '#FC8019'],
    ['PhonePe', '#5F259F'], ['Paytm', '#00BAF2'], ['Flipkart', '#2874F0'], ['Amazon', '#FF9900'], ['Netflix', '#E50914'], ['Spotify', '#1DB954'], ['Discord', '#5865F2'],
    ['GitHub', '#24292F'], ['WhatsApp', '#25D366'], ['Telegram', '#229ED9'], ['Snapchat', '#FFFC00'], ['Minecraft', '#4CAF50'], ['Free Fire', '#FF6B00'], ['BGMI', '#F2A900'], ['GTA', '#F59E0B'],
    ['Roblox', '#E2231A'], ['Valorant', '#FF4655'], ['Marvel', '#ED1D24'], ['DC', '#0078F0'], ['Anime', '#F472B6'], ['Manhwa', '#8B5CF6'], ['React', '#61DAFB'], ['Python', '#3776AB'], ['JavaScript', '#F7DF1E'], ['Android', '#3DDC84'], ['Windows', '#0078D4'],
  ];
  const THUMB_LAYOUTS = [['auto', 'Auto', 'ratio'], ['hero', 'Hero', 'image'], ['bigword', 'Big word', 'text'], ['story', 'Story', 'layout'], ['object', 'Object', 'target']];
  const THUMB_EXPR = [['auto', 'Auto'], ['serious', 'Serious'], ['smile', 'Smile'], ['shocked', 'Shocked'], ['curious', 'Curious'], ['funny', 'Funny']];
  const THUMB_PALS = [
    { id: 'red', name: 'Red Glow', bg: '#0A0A0A', g1: '#E10600', g2: '#6B0000', accent: '#FFFFFF', under: '#E10600' },
    { id: 'teal', name: 'Teal × Orange', bg: '#081218', g1: '#0EA5E9', g2: '#F97316', accent: '#FFFFFF', under: '#F97316' },
    { id: 'night', name: 'Night Blue', bg: '#070B18', g1: '#2563EB', g2: '#0E7490', accent: '#E0F2FE', under: '#22D3EE' },
    { id: 'royal', name: 'Royal Stage', bg: '#12081F', g1: '#7C3AED', g2: '#DB2777', accent: '#FDE68A', under: '#F59E0B' },
    { id: 'gold', name: 'Gold Spark', bg: '#0C0A06', g1: '#F59E0B', g2: '#B45309', accent: '#FFFBEB', under: '#FBBF24' },
    { id: 'custom', name: 'Custom', bg: '#0A0F1C', g1: '#2563EB', g2: '#22D3EE', accent: '#FFFFFF', under: '#22D3EE' },
  ];
  const THUMB_FIXES = ['Make the face bigger', 'Make title text bigger', 'Fix spelling mistakes', 'Keep the same character', 'Make logos sharp and clear', 'Keep background simple', 'Add more glow', 'Strict 16:9 1280×720', 'No extra random text', 'Higher contrast / CTR punch'];
  const thumbState = {
    title: '', kicker: '', layout: 'auto', exp: 'auto', pal: 'red', custom: { bg: '#0A0F1C', g1: '#2563EB', g2: '#22D3EE', accent: '#FFFFFF' },
    charHash: null, charName: '', logos: [], styleHash: null, styleName: '', manualBrands: [], prompt: '', fixOn: [], generated: null,
  };
  function loadDraft() { try { const d = KV.get('thumbDraft', null); if (d && typeof d === 'object') Object.assign(thumbState, d); } catch (e) { } }
  function saveDraft() {
    try {
      const gen = thumbState.generated ? { hash: thumbState.generated.hash, at: thumbState.generated.at, note: thumbState.generated.note } : null;
      const shallow = Object.assign({}, thumbState, { generated: gen });
      KV.set('thumbDraft', shallow);
    } catch (e) { }
  }
  function thumbPalette(s) { const p = THUMB_PALS.find(x => x.id === s.pal) || THUMB_PALS[0]; return p.id === 'custom' ? Object.assign({}, p, s.custom) : p; }
  function detectBrands(title) {
    const t = String(title || '').toLowerCase();
    return THUMB_BRANDS.filter(([name]) => t.includes(name.toLowerCase())).map(([name]) => name).concat(thumbState.manualBrands.filter(x => !THUMB_BRANDS.some(b => b[0] === x)));
  }
  function thumbAttachments(s) {
    const list = [];
    if (s.charHash) list.push({ n: 'Image 1', label: 'Character — MANDATORY (same face, hair & outfit)', hash: s.charHash, name: s.charName || 'Character' });
    detectBrands(s.title + ' ' + s.kicker).slice(0, 4).forEach((b, i) => { const meta = s.logos.find(x => x.name === b); if (meta && meta.hash) list.push({ n: 'Image ' + (list.length + 1), label: 'Logo — ' + b + ' (keep sharp, exact design)', hash: meta.hash, name: meta.name }); });
    (s.logos || []).filter(m => m && m.hash && !list.some(x => x.hash === m.hash)).slice(0, 3).forEach(m => list.push({ n: 'Image ' + (list.length + 1), label: 'Extra logo — ' + m.name, hash: m.hash, name: m.name }));
    if (s.styleHash) list.push({ n: 'Image ' + (list.length + 1), label: 'Style reference — match colours, glow & composition only', hash: s.styleHash, name: s.styleName || 'Style ref' });
    return list;
  }
  function buildThumbPrompt(s) {
    const pal = thumbPalette(s), lay = s.layout === 'auto' ? (s.exp === 'shocked' ? 'hero' : 'hero') : s.layout;
    const title = String(s.title || '').trim(), kicker = String(s.kicker || '').trim();
    const brands = detectBrands(title + ' ' + kicker);
    const expr = s.exp === 'auto' ? 'intense, engaging expression that fits the title' : s.exp;
    const attach = thumbAttachments(s);
    const layoutDesc = {
      hero: 'Character on the right third, huge bold title text on the left two-thirds, stacked 2–3 lines, strong brush underline under the key word, subject slightly overlapping the text edge for depth.',
      bigword: 'One giant bold keyword behind/next to the character, character on the right, smaller supporting title line, accent brush underline.',
      story: 'Character on the left, a clear 2-line story text block on the right, small brand badges in the corner, a simple prop or scene element linking them.',
      object: 'Main object / product hero in the centre-right with glow, character reacting on the left, bold title top/left, clean dark background.',
    }[lay];
    let p = `Create a high-CTR YouTube thumbnail in 16:9, 1280×720, in ONE consistent anime illustration style: high-detail anime / manhwa illustration, semi-realistic digital painting, crisp cel shading, cinematic rim light and glow, rich colour depth, clean dark background, no clutter, no watermark, no UI or frame.`;
    p += `\n\nVIDEO TITLE: "${title}"`;
    p += `\nEXACT ON-THUMBNAIL TEXT: "${kicker || title}" (spell every word exactly; do not add extra random text)`;
    p += `\nLAYOUT (${lay}): ${layoutDesc}`;
    p += `\nCHARACTER EXPRESSION: ${expr}; expressive eyes, strong readable emotion at small size.`;
    p += `\nCOLOUR PALETTE: background ${pal.bg}, primary glow ${pal.g1}, secondary glow ${pal.g2}, text ${pal.accent}, underline / accent ${pal.under}. Keep high contrast and readable text at thumbnail size.`;
    if (attach.length) p += `\n\nATTACHED IMAGES (use them in this exact order):\n` + attach.map(a => `${a.n}: ${a.label}`).join('\n');
    p += `\nCHARACTER RULE: use the exact same character face, hair, eyes and outfit from Image 1 — do not change identity.`;
    if (brands.length) p += `\nLOGOS: show ${brands.join(', ')} logos cleanly and sharply; keep their original shapes and colours; place them small and readable near a corner or beside the title.`;
    p += `\nCOMPOSITION: keep key elements inside a 6% safe margin, face clearly visible, title readable on a small phone screen, subject separated from the background with rim light.`;
    if (s.styleHash) p += `\nSTYLE REFERENCE: use the attached style reference only for palette, lighting and layout energy — do not copy its text.`;
    if (brands.length) p += `\nBrands detected from title: ${brands.join(', ')}.`;
    return p;
  }
  function thumbPromptWithFixes(s) {
    let p = s.prompt || buildThumbPrompt(s);
    if (s.fixOn && s.fixOn.length) p += '\n\nIMPORTANT FIXES: ' + s.fixOn.join('; ') + '.';
    return p;
  }
  async function promptGeminiKeyV3() {
    const inp = h('input', { class: 'input', type: 'password', placeholder: 'Paste AQ.… or AIza… key', autocomplete: 'off', spellcheck: 'false', 'aria-label': 'Gemini API key' });
    const ok = await UI.dialog({ title: 'Gemini API key needed', text: 'Image generation runs on your own free Gemini API key. Get one at aistudio.google.com/api-keys. The key is saved only on this phone.', icon: 'key', body: h('div', { style: 'margin:10px 0' }, inp), actions: [{ label: 'Cancel', kind: 'secondary', value: false }, { label: 'Save key', kind: 'primary', value: true }], cancelValue: false });
    if (!ok) return null;
    const k = inp.value.trim();
    if (k.length < 20) { UI.toast('That key looks too short.', { type: 'err' }); return null; }
    await AI.setKey(k); UI.toast('Gemini key saved on this device', { type: 'ok' }); return k;
  }
  async function aiImageRequest(parts, opts = {}) {
    let key = await AI.getKey();
    if (!key) key = await promptGeminiKeyV3();
    if (!key) throw Object.assign(new Error('Add your Gemini API key to generate images.'), { code: 'nokey' });
    if (!U.online()) throw Object.assign(new Error('Internet is needed for AI image generation. Your offline tools and Prompt Builder still work.'), { code: 'offline' });
    const models = opts.models || ['gemini-2.5-flash-image', 'gemini-2.0-flash-preview-image-generation', 'gemini-2.5-flash-image-preview', 'gemini-2.0-flash-exp-image-generation'];
    let lastErr = null;
    for (const mdl of models) {
      const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 70000);
      try {
        const res = await fetch(CONFIG.GEMINI.ENDPOINT + encodeURIComponent(mdl) + ':generateContent', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key }, body: JSON.stringify({ contents: [{ role: 'user', parts }], generationConfig: { responseModalities: ['TEXT', 'IMAGE'] } }), signal: ctl.signal });
        clearTimeout(to);
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          const msg = (data.error && data.error.message) || ('HTTP ' + res.status);
          lastErr = new Error(msg);
          if (res.status === 404 || /not found|not supported|unsupported/i.test(msg)) continue;
          if (res.status === 400 && /API key|API_KEY/i.test(msg)) throw new Error('The Gemini key looks incorrect. Update it in Settings → AI.');
          if (res.status === 429) throw new Error('AI is busy or free image quota is used up. Try again later or use Prompt Builder + ChatGPT.');
          throw new Error('Gemini image request failed: ' + msg);
        }
        const partsOut = (((data.candidates || [])[0] || {}).content || {}).parts || [];
        let img = null, text = '';
        for (const p of partsOut) {
          if (p.text) text += p.text;
          const id = p.inlineData || p.inline_data;
          if (id && id.data && /^image\//.test(id.mimeType || id.mime_type || 'image/png')) img = { mime: id.mimeType || id.mime_type || 'image/png', data: id.data };
        }
        if (img) { const bin = U.b64ToBytes(img.data); const blob = new Blob([bin], { type: img.mime }); return { blob, text, model: mdl }; }
        lastErr = new Error(text ? 'Gemini replied with text only, not an image: ' + text.slice(0, 160) : 'No image returned. This key/model may not support image output.');
      } catch (e) {
        clearTimeout(to);
        if (e && e.name === 'AbortError') { lastErr = new Error('Image request timed out. Try again.'); continue; }
        if (e && /Failed to fetch|NetworkError/i.test(e.message || '')) throw new Error('Network error. Check your internet and try again.');
        lastErr = e;
        if (e && e.code) throw e;
      }
    }
    throw Object.assign(new Error((lastErr && lastErr.message) || 'Image generation is not available with this Gemini key. Use Prompt Builder and paste it into ChatGPT or Gemini. It works with free image tools too.'), { code: 'nomodel' });
  }
  function thumbSvg(s) {
    const pal = thumbPalette(s), W = 1280, H = 720;
    const title = (s.kicker || s.title || 'YOUR TITLE HERE').trim() || 'YOUR TITLE HERE';
    const lay = s.layout === 'auto' ? 'hero' : s.layout;
    const brands = detectBrands(s.title + ' ' + s.kicker).slice(0, 3);
    const expr = s.exp === 'auto' ? 'serious' : s.exp;
    const words = title.toUpperCase().split(/\s+/).filter(Boolean);
    const availW = lay === 'story' ? 640 : 800;
    const fit = (len, cap) => Math.max(46, Math.min(cap, Math.floor(availW / Math.max(4, len * 0.60))));
    const wrapW = (list, maxChars, cap) => {
      const out = []; let cur = '';
      list.forEach(w => { if (cur && (cur + ' ' + w).length > maxChars) { out.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); });
      if (cur) out.push(cur);
      return out;
    };
    let mainLines = [], subLines = [], fs = 104, subFs = 40;
    if (lay === 'bigword') {
      const giant = words[0] || 'TITLE';
      mainLines = giant.length <= 11 ? [giant] : wrapW([giant], 10);
      fs = Math.min(...mainLines.map(l => fit(l.length, mainLines.length > 1 ? 118 : 190)));
      subLines = wrapW(words.slice(1), 26, 0).slice(0, 2);
      subFs = 44;
    } else {
      mainLines = wrapW(words, 15, 0).slice(0, 3);
      if (!mainLines.length) mainLines = ['YOUR TITLE'];
      const base = mainLines.length > 2 ? 86 : mainLines.length === 2 ? 98 : 118;
      fs = Math.min(base, ...mainLines.map(l => fit(l.length, base)));
      if (!fit(mainLines[0].length, base) && mainLines.length > 1) { /* keep */ }
      subLines = [];
    }
    const left = lay === 'story' ? 580 : 64;
    const topBase = 110 + fs * 0.82;
    const lineEls = mainLines.map((ln, i) => `<text x="${left}" y="${Math.round(topBase + i * fs * 1.02)}" font-family="Arial Black, Impact, sans-serif" font-weight="900" font-size="${Math.round(fs)}" fill="${pal.accent}" stroke="#000" stroke-width="${Math.max(6, Math.round(fs * 0.07))}" paint-order="stroke" letter-spacing="-2">${escSvg(ln)}</text>`).join('');
    const lastMainY = topBase + Math.max(0, mainLines.length - 1) * fs * 1.02;
    const subY0 = lastMainY + 56;
    const subEls = subLines.map((ln, i) => `<text x="${left}" y="${Math.round(subY0 + i * 52)}" font-family="Arial Black, Impact, sans-serif" font-weight="900" font-size="${subFs}" fill="${pal.accent}" stroke="#000" stroke-width="6" paint-order="stroke" letter-spacing="-1">${escSvg(ln)}</text>`).join('');
    const uy = Math.round((subLines.length ? subY0 + (subLines.length - 1) * 52 : lastMainY) + 30);
    const ulW = Math.min(660, Math.max(220, (mainLines[0] || title).length * fs * 0.54));
    // character silhouette (original app mascot style, no copied art)
    const cx = lay === 'story' ? 285 : 985, cy = 390;
    const face = expr === 'smile' ? `<path d="M${cx - 38} ${cy + 18} Q${cx} ${cy + 62} ${cx + 38} ${cy + 18}" stroke="#0B1220" stroke-width="9" fill="none" stroke-linecap="round"/>` : expr === 'shocked' ? `<ellipse cx="${cx}" cy="${cy + 28}" rx="20" ry="26" fill="#0B1220"/>` : expr === 'funny' ? `<path d="M${cx - 42} ${cy + 20} Q${cx - 10} ${cy + 56} ${cx + 44} ${cy + 12}" stroke="#0B1220" stroke-width="9" fill="none" stroke-linecap="round"/>` : expr === 'curious' ? `<path d="M${cx - 36} ${cy + 24} Q${cx} ${cy + 36} ${cx + 36} ${cy + 14}" stroke="#0B1220" stroke-width="8" fill="none" stroke-linecap="round"/>` : `<path d="M${cx - 38} ${cy + 24} L${cx + 38} ${cy + 24}" stroke="#0B1220" stroke-width="9" stroke-linecap="round"/>`;
    const eyes = expr === 'shocked' ? `<circle cx="${cx - 34}" cy="${cy - 30}" r="15" fill="#fff"/><circle cx="${cx + 34}" cy="${cy - 30}" r="15" fill="#fff"/><circle cx="${cx - 34}" cy="${cy - 30}" r="6" fill="#0B1220"/><circle cx="${cx + 34}" cy="${cy - 30}" r="6" fill="#0B1220"/>` : `<path d="M${cx - 56} ${cy - 30} Q${cx - 34} ${cy - 50} ${cx - 12} ${cy - 30}" stroke="#0B1220" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M${cx + 12} ${cy - 30} Q${cx + 34} ${cy - 50} ${cx + 56} ${cy - 30}" stroke="#0B1220" stroke-width="10" fill="none" stroke-linecap="round"/>`;
    const logoEls = brands.map((b, i) => { const col = (THUMB_BRANDS.find(x => x[0] === b) || [b, '#2563EB'])[1]; return `<g transform="translate(${64 + i * 186}, 634)"><rect width="172" height="50" rx="12" fill="#0A101B" stroke="${col}" stroke-width="3"/><circle cx="26" cy="25" r="14" fill="${col}"/><text x="48" y="33" font-family="Arial, sans-serif" font-weight="700" font-size="20" fill="#fff">${escSvg(b.slice(0, 11))}</text></g>`; }).join('');
    const footerEls = brands.length ? logoEls : `<text x="${left}" y="654" font-family="Arial, sans-serif" font-weight="700" font-size="26" fill="${pal.accent}" opacity=".82">${escSvg((s.title || 'Type your video title to start').slice(0, 54))}</text>`;
    return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Thumbnail sketch preview">
      <defs>
        <radialGradient id="bg" cx="72%" cy="38%" r="84%"><stop offset="0%" stop-color="${pal.g1}" stop-opacity=".85"/><stop offset="46%" stop-color="${pal.g2}" stop-opacity=".5"/><stop offset="100%" stop-color="${pal.bg}"/></radialGradient>
        <linearGradient id="char" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${pal.g1}"/><stop offset="100%" stop-color="${pal.g2}"/></linearGradient>
        <filter id="glow"><feGaussianBlur stdDeviation="16" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>
      <rect width="${W}" height="${H}" fill="${pal.bg}"/><rect width="${W}" height="${H}" fill="url(#bg)"/>
      <circle cx="${cx}" cy="${cy - 70}" r="220" fill="${pal.g1}" opacity=".28" filter="url(#glow)"/>
      <g opacity=".9"><ellipse cx="${cx}" cy="${cy - 120}" rx="86" ry="96" fill="url(#char)"/><path d="M${cx - 70} ${cy - 180} L${cx - 42} ${cy - 260} L${cx - 12} ${cy - 188} L${cx + 20} ${cy - 268} L${cx + 48} ${cy - 184} L${cx + 84} ${cy - 244} L${cx + 72} ${cy - 120} Z" fill="${pal.g2}"/><ellipse cx="${cx}" cy="${cy + 8}" rx="70" ry="82" fill="#FFE4CF"/>${eyes}${face}<path d="M${cx - 205} ${cy + 156} Q${cx - 195} ${cy + 96} ${cx - 120} ${cy + 96} L${cx + 120} ${cy + 96} Q${cx + 195} ${cy + 96} ${cx + 205} ${cy + 156} L${cx + 240} ${H} L${cx - 240} ${H} Z" fill="url(#char)"/></g>
      ${lineEls}${subEls}
      <path d="M${left} ${uy} Q${left + ulW * 0.5} ${uy - 14} ${left + ulW} ${uy - 4} L${left + ulW - 8} ${uy + 20} Q${left + ulW * 0.5} ${uy + 8} ${left + 4} ${uy + 24} Z" fill="${pal.under}" filter="url(#glow)"/>
      ${footerEls}
      <rect x="18" y="18" width="1244" height="684" rx="18" fill="none" stroke="#ffffff" stroke-opacity=".08" stroke-width="2"/>
    </svg>`;
  }
  function escSvg(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

  Nav.register('thumb', (params = {}) => {
    loadDraft();
    let histOpen = false, histQuery = '';
    const body = h('div', { class: 'scroll' });
    const el = h('div', null,
      h('div', { class: 'topbar' }, h('button', { class: 'ibtn', 'aria-label': 'Back', onclick: () => Nav.back() }, ic('back')), h('div', { class: 'title', text: 'AI Thumbnail Maker' }),
        h('button', { class: 'ibtn', 'aria-label': 'Prompt history', onclick: () => openHistory() }, ic('clock'))),
      body);
    let tileRefs = {};
    function refreshUI() { saveDraft(); renderPreview(); updateAttachmentInfo(); }
    let previewEl, attachEl, promptBox, resultEl, genBtn;
    function renderPreview() { if (previewEl) previewEl.innerHTML = thumbSvg(thumbState); }
    function paletteInfo() { const p = thumbPalette(thumbState); return 'BG ' + p.bg + ' · Glow ' + p.g1 + ' / ' + p.g2 + ' · Accent ' + p.accent; }
    function updateAttachmentInfo() {
      if (attachEl) {
        const att = thumbAttachments(thumbState); attachEl.innerHTML = '';
        if (!att.length) attachEl.appendChild(h('div', { class: 't-cap muted', text: 'Image 1 — Character is mandatory. Add a character photo below.' }));
        att.forEach(a => attachEl.appendChild(h('div', { class: 'row', style: 'gap:8px;padding:4px 0' }, h('span', { class: 'badge accent' }, a.n), h('span', { class: 'grow', style: 'font-size:12.5px', text: a.label }))));
      }
    }
    function render() {
      body.innerHTML = '';
      body.append(h('div', { class: 'v3-hero' }, h('div', { class: 'ic-wrap' }, ic('sparkles', 'sm')), h('div', { class: 'grow' }, h('h3', { text: 'AI Thumbnail Maker' }), h('p', { text: 'Type your video title → get a ready thumbnail prompt + images-to-attach list, or generate the thumbnail directly with your own Gemini key.' }))));
      previewEl = h('div', { class: 'thumb-prev', style: 'margin:8px 16px' });
      previewEl.innerHTML = thumbSvg(thumbState);
      body.appendChild(previewEl);
      body.appendChild(h('div', { class: 't-cap muted', style: 'padding:0 18px 4px', text: 'Live 16:9 sketch · final image is generated from the prompt/attachments' }));
      const wrap = h('div', { class: 'col', style: 'gap:14px;padding:10px 16px 28px' });
      // title + kicker
      const titleInp = h('input', { class: 'input', maxlength: 120, placeholder: 'Type your video title here…', value: thumbState.title, 'aria-label': 'Video title' });
      titleInp.addEventListener('input', () => { thumbState.title = titleInp.value; refreshUI(); });
      const kickerInp = h('input', { class: 'input', maxlength: 48, placeholder: 'Big thumbnail text (optional — default uses title)', value: thumbState.kicker, 'aria-label': 'Thumbnail text' });
      kickerInp.addEventListener('input', () => { thumbState.kicker = kickerInp.value; refreshUI(); });
      wrap.append(UI.field('Your video title', titleInp), UI.field('Thumbnail text / kicker (optional)', kickerInp));
      // layout
      const layWrap = h('div', { style: 'display:grid;grid-template-columns:repeat(5,1fr);gap:6px' });
      THUMB_LAYOUTS.forEach(([id, name, icon]) => layWrap.appendChild(h('button', { class: 'anim-chip' + (thumbState.layout === id ? ' on' : ''), style: 'min-width:0;padding:8px 2px', onclick: () => { thumbState.layout = id; saveDraft(); render(); } }, ic(icon, 'sm'), h('span', { text: name }))));
      wrap.append(UI.field('Layout', layWrap));
      // expression
      wrap.append(UI.field('Character expression', UI.chips(THUMB_EXPR.map(([v, l]) => ({ value: v, label: l })), thumbState.exp, (v) => { thumbState.exp = v; refreshUI(); }, { style: 'padding:2px 0;flex-wrap:wrap' })));
      // palette
      const palRow = h('div', { class: 'row', style: 'gap:8px;flex-wrap:wrap' });
      THUMB_PALS.forEach(p => { const sw = h('button', { class: 'pal-swatch' + (thumbState.pal === p.id ? ' on' : ''), title: p.name, 'aria-label': p.name, style: 'background:linear-gradient(135deg,' + (p.id === 'custom' ? thumbState.custom.g1 : p.g1) + ' 0 50%,' + (p.id === 'custom' ? thumbState.custom.bg : p.bg) + ' 50% 100%)', onclick: () => { thumbState.pal = p.id; saveDraft(); render(); } }); palRow.appendChild(sw); });
      wrap.append(UI.field('Colour palette — ' + paletteInfo(), palRow));
      if (thumbState.pal === 'custom') {
        const cc = h('div', { class: 'row', style: 'gap:8px;flex-wrap:wrap' });
        [['bg', 'Background'], ['g1', 'Glow 1'], ['g2', 'Glow 2'], ['accent', 'Text']].forEach(([k, lab]) => { const inp = h('input', { type: 'color', value: thumbState.custom[k], 'aria-label': lab, style: 'width:46px;height:40px;border:none;background:none' }); inp.addEventListener('input', () => { thumbState.custom[k] = inp.value; refreshUI(); }); cc.appendChild(h('label', { class: 'col', style: 'gap:3px;font-size:11px;color:var(--muted)' }, lab, inp)); });
        wrap.appendChild(cc);
      }
      // assets
      const pickChar = h('button', { class: 'btn secondary block', onclick: async () => {
        const fs = await U.pickFiles('image/*', false); if (!fs.length) return;
        try { const m = await Media.importFile(fs[0], { kind: 'image' }); thumbState.charHash = m.hash; thumbState.charName = fs[0].name; refreshUI(); renderAssetLabels(); } catch (e) { UI.toast(e.message, { type: 'err' }); }
      } }, ic('image', 'sm'), 'Choose character image (mandatory)');
      const charLbl = h('div', { class: 't-cap', id: 'charLbl' });
      const pickLogos = h('button', { class: 'btn secondary sm', onclick: async () => {
        const fs = await U.pickFiles('image/*', true); if (!fs.length) return;
        for (const f of fs.slice(0, 3)) { try { const m = await Media.importFile(f, { kind: 'image' }); thumbState.logos.push({ hash: m.hash, name: f.name.replace(/\.[^.]+$/, '').slice(0, 22) }); } catch (e) { } }
        thumbState.logos = thumbState.logos.slice(0, 4); refreshUI(); renderAssetLabels();
      } }, ic('plus', 'sm'), 'Logos');
      const pickStyle = h('button', { class: 'btn secondary sm', onclick: async () => {
        const fs = await U.pickFiles('image/*', false); if (!fs.length) return;
        try { const m = await Media.importFile(fs[0], { kind: 'image' }); thumbState.styleHash = m.hash; thumbState.styleName = fs[0].name; refreshUI(); renderAssetLabels(); } catch (e) { UI.toast(e.message, { type: 'err' }); }
      } }, ic('brush', 'sm'), 'Style reference');
      const brandsRow = h('div', { class: 'chips', style: 'padding:2px 0;flex-wrap:wrap' });
      const autoBrands = () => detectBrands(thumbState.title + ' ' + thumbState.kicker);
      const renderBrands = () => {
        brandsRow.innerHTML = '';
        const all = Array.from(new Set(THUMB_BRANDS.slice(0, 20).map(b => b[0]))).slice(0, 14);
        const det = autoBrands();
        all.forEach(b => { const on = det.includes(b); brandsRow.appendChild(h('button', { class: 'chip' + (on ? ' on' : ''), onclick: () => { if (thumbState.manualBrands.includes(b)) thumbState.manualBrands = thumbState.manualBrands.filter(x => x !== b); else thumbState.manualBrands.push(b); refreshUI(); renderBrands(); renderPreview(); } }, b)); });
        if (det.length) brandsRow.appendChild(h('span', { class: 'badge accent' }, 'Detected: ' + det.join(', ')));
      };
      const assetsCard = h('div', { class: 'card', style: 'padding:12px;display:flex;flex-direction:column;gap:8px' },
        h('div', { class: 't-head', text: 'Assets to attach' }),
        h('div', { class: 't-cap muted', text: 'Character is mandatory. Brand logos are auto-detected from the title — add extra logo images if you have them.' }),
        pickChar, charLbl,
        h('div', { class: 'row', style: 'flex-wrap:wrap;gap:6px' }, pickLogos, pickStyle),
        h('div', { class: 'row', style: 'flex-wrap:wrap;gap:6px' },
          h('button', { class: 'btn ghost sm', onclick: () => { thumbState.charHash = null; thumbState.charName = ''; renderAssetLabels(); refreshUI(); } }, 'Clear character'),
          h('button', { class: 'btn ghost sm', onclick: () => { thumbState.logos = []; thumbState.styleHash = null; thumbState.styleName = ''; renderAssetLabels(); refreshUI(); } }, 'Clear extras')),
        h('div', { class: 'lbl', text: 'Brand logos (tap to toggle)' }), brandsRow);
      function renderAssetLabels() {
        charLbl.innerHTML = ''; charLbl.appendChild(h('span', { class: thumbState.charHash ? 'badge ok' : 'badge dim' }, thumbState.charHash ? 'Character: ' + (thumbState.charName || 'selected') : 'No character selected yet'));
        renderBrands();
      }
      wrap.append(assetsCard);
      // prompt + generate
      promptBox = h('div', { class: 'card', style: 'padding:12px;display:flex;flex-direction:column;gap:8px;display:none' });
      resultEl = h('div', { class: 'card', style: 'padding:12px;display:none' });
      const promptBtn = h('button', { class: 'btn primary block', onclick: () => {
        if (!thumbState.title.trim()) { UI.toast('Type your video title first.', { type: 'warn' }); titleInp.focus(); return; }
        if (!thumbState.charHash) { UI.toast('Add your character image — it is mandatory for a consistent thumbnail style.', { type: 'warn', ms: 2600 }); pickChar.scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
        thumbState.prompt = buildThumbPrompt(thumbState); thumbState.fixOn = []; saveDraft(); saveHist(); renderPromptBox(); promptBox.scrollIntoView({ block: 'start', behavior: 'smooth' });
      } }, ic('sparkles', 'sm'), 'Generate prompt');
      const genBtnMain = h('button', { class: 'btn secondary block', onclick: async () => {
        if (!thumbState.title.trim()) { UI.toast('Type your video title first.', { type: 'warn' }); return; }
        if (!thumbState.charHash) { UI.toast('Add your character image (mandatory) before generating.', { type: 'warn', ms: 2600 }); return; }
        if (!thumbState.prompt) thumbState.prompt = buildThumbPrompt(thumbState);
        await generateImage();
      } }, ic('wand', 'sm'), 'Generate image with Gemini (own key)');
      wrap.append(promptBtn, genBtnMain, promptBox, resultEl);
      wrap.appendChild(h('div', { class: 't-cap muted', text: 'Prompt Builder works fully offline and free. Direct image generation sends your prompt + attached reference images to Google Gemini only when you tap Generate Image, using your own saved key.' }));
      body.appendChild(wrap);
      attachEl = null;
      renderAssetLabels();
      if (thumbState.prompt) renderPromptBox();
      if (thumbState.generated && thumbState.generated.dataUrl) renderResult(thumbState.generated.dataUrl, thumbState.generated.note || '');
      if (params.projectId) { const n = h('div', { class: 'banner ok', style: 'margin:8px 16px' }, ic('info', 'sm'), h('div', { class: 'grow', text: 'Generated thumbnail has a “Set as cover” button for the project you came from.' })); body.insertBefore(n, body.children[1] || body.firstChild); }
    }
    function renderPromptBox() {
      promptBox.style.display = ''; promptBox.innerHTML = '';
      const ta = h('textarea', { class: 'input', rows: 9, readonly: true, style: 'font-size:13px;line-height:19px;min-height:190px', 'aria-label': 'Thumbnail prompt' }); ta.value = thumbPromptWithFixes(thumbState);
      const att = thumbAttachments(thumbState);
      promptBox.append(
        h('div', { class: 'row' }, h('div', { class: 'grow t-head', text: 'Thumbnail prompt ready' }), h('span', { class: 'badge accent' }, 'Prompt')),
        ta,
        h('div', { class: 't-cap muted', text: 'Attach these images in this exact order:' }),
        h('div', { class: 'card list' }, att.length ? att.map(a => h('div', { class: 'li' }, h('span', { class: 'badge accent' }, a.n), h('div', { class: 'grow', style: 'font-size:12.5px', text: a.label }))) : h('div', { class: 'li' }, h('div', { class: 'grow li-s', text: 'No attachments yet — add character image above.' }))),
        h('div', { class: 'row', style: 'flex-wrap:wrap;gap:6px' },
          h('button', { class: 'btn primary sm', onclick: async () => { try { await AIScreens.copyText(ta.value); UI.toast('Prompt copied ✓', { type: 'ok', ms: 1400 }); } catch (e) { ta.select(); UI.toast('Long-press to copy the prompt', { ms: 1800 }); } } }, ic('copy', 'sm'), 'Copy prompt'),
          h('button', { class: 'btn secondary sm', onclick: async () => { try { await AIScreens.copyText(ta.value); } catch (e) { } U.openLink('https://chatgpt.com/'); } }, ic('link', 'sm'), 'Open ChatGPT'),
          h('button', { class: 'btn secondary sm', onclick: async () => { try { await AIScreens.copyText(ta.value); } catch (e) { } U.openLink('https://gemini.google.com/app'); } }, ic('sparkles', 'sm'), 'Open Gemini'),
          h('button', { class: 'btn ghost sm', onclick: () => saveHist() }, ic('bookmark', 'sm'), 'Save to history')),
        h('div', { class: 'lbl', text: 'Fix prompt' }),
        h('div', { class: 'chips', style: 'flex-wrap:wrap;padding:2px 0' }, THUMB_FIXES.map(f => h('button', { class: 'chip' + (thumbState.fixOn.includes(f) ? ' on' : ''), onclick: () => { if (thumbState.fixOn.includes(f)) thumbState.fixOn = thumbState.fixOn.filter(x => x !== f); else thumbState.fixOn.push(f); renderPromptBox(); } }, f))),
      );
    }
    function saveHist(extra) {
      if (!thumbState.prompt) return null;
      const arr = KV.get('thumbHist', []) || [];
      const item = { id: U.uid('th'), ts: Date.now(), s: U.clone(Object.assign({}, thumbState, { generated: null })), prompt: thumbPromptWithFixes(thumbState), attach: thumbAttachments(thumbState).map(a => ({ n: a.n, label: a.label })) };
      // avoid duplicate spam for same prompt within 10s
      if (arr[0] && arr[0].prompt === item.prompt && Date.now() - arr[0].ts < 8000) return arr[0];
      arr.unshift(item); KV.set('thumbHist', arr.slice(0, 30));
      return item;
    }
    function openHistory() {
      const bodyH = h('div', { class: 'col', style: 'gap:10px' });
      const sh = UI.sheet({ title: 'Prompt history', body: bodyH });
      const renderH = () => {
        bodyH.innerHTML = '';
        const q = h('input', { class: 'input', type: 'search', placeholder: 'Search history…', 'aria-label': 'Search history' });
        const list = h('div', { class: 'card list' });
        const draw = () => {
          const arr = (KV.get('thumbHist', []) || []).filter(x => !q.value.trim() || (x.prompt + ' ' + (x.s.title || '')).toLowerCase().includes(q.value.trim().toLowerCase()));
          list.innerHTML = '';
          if (!arr.length) { list.appendChild(h('div', { class: 'li' }, h('div', { class: 'grow li-s', text: 'No prompt history yet. Generate a prompt and it saves here automatically.' }))); return; }
          arr.forEach(it => {
            const when = new Date(it.ts).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
            list.appendChild(h('div', { class: 'li', style: 'align-items:flex-start;gap:8px' },
              h('button', { class: 'grow', style: 'text-align:left;background:none;border:0;color:inherit;padding:0;min-height:0', onclick: () => { Object.assign(thumbState, U.clone(it.s)); thumbState.prompt = it.prompt; saveDraft(); sh.close(); render(); if (it.s.title) UI.toast('Prompt reopened', { ms: 1200 }); } },
                h('div', { class: 'li-t ell', text: it.s.title || 'Untitled' }), h('div', { class: 'li-s', text: (it.s.layout || 'hero') + ' layout · ' + when }), h('div', { class: 't-cap muted', style: 'margin-top:3px', text: it.prompt.slice(0, 100) + '…' })),
              h('button', { class: 'ibtn sm', 'aria-label': 'Copy prompt', onclick: async () => { try { await AIScreens.copyText(it.prompt); UI.toast('Copied', { type: 'ok', ms: 1000 }); } catch (e) { } } }, ic('copy', 'sm')),
              h('button', { class: 'ibtn sm', 'aria-label': 'Delete history item', onclick: () => { const a = (KV.get('thumbHist', []) || []).filter(x => x.id !== it.id); KV.set('thumbHist', a); draw(); } }, ic('trash', 'sm'))));
          });
        };
        q.addEventListener('input', U.debounce(draw, 120));
        bodyH.append(q, list, h('button', { class: 'btn ghost sm', onclick: async () => { if (await UI.confirm('Clear history?', 'All saved thumbnail prompts will be removed.', 'Clear', true)) { KV.set('thumbHist', []); draw(); } } }, ic('trash', 'sm'), 'Clear history'));
        draw();
      };
      renderH();
    }
    async function generateImage() {
      // Ask for the key before opening the busy overlay (prevents stacked dialogs)
      if (!(await AI.hasOwnKey())) { const k = await promptGeminiKeyV3(); if (!k) return; }
      if (!U.online()) { UI.alert('You\'re offline', 'AI image generation needs internet. Your prompt is ready — copy it and use ChatGPT/Gemini later, or keep editing offline.', 'offline', 'warn'); return; }
      const prompt = thumbPromptWithFixes(thumbState);
      const att = thumbAttachments(thumbState);
      const parts = [{ text: prompt }];
      for (const a of att) {
        try { const blob = await Media.blob(a.hash); if (blob) { const b64 = await U.blobToB64(blob); parts.push({ inline_data: { mime_type: blob.type || 'image/png', data: b64 } }); } } catch (e) { }
      }
      const b = Shell.busy('Generating thumbnail…', { progress: true, text: 'Sending prompt + references to Gemini…', onCancel: () => { if (genCtl) genCtl.abort(); } });
      genCtl = new AbortController(); b.set(0.15);
      try {
        const r = await aiImageRequest(parts);
        b.set(0.85, 'Saving thumbnail…');
        const dataUrl = await blobToDataUrl(r.blob);
        const media = await Media.importFile(new File([r.blob], 'ai-thumbnail-' + Date.now() + '.png', { type: r.blob.type || 'image/png' }), { kind: 'image' });
        thumbState.generated = { dataUrl, hash: media.hash, at: Date.now(), note: 'Generated with ' + (r.model || 'Gemini') };
        saveDraft(); saveHist();
        b.set(1, 'Done!'); await U.sleep(200); b.close();
        renderResult(dataUrl, thumbState.generated.note);
        UI.toast('Thumbnail generated ✓', { type: 'ok' });
      } catch (e) {
        b.close();
        if (e && e.code === 'nokey') return;
        UI.dialog({ title: 'Direct generation didn\'t work', text: (e.message || 'Image generation is unavailable right now.') + '\n\nNo problem — your thumbnail prompt is ready. Copy it and paste into ChatGPT / Gemini with the attached images. Prompt Builder works 100% free.', icon: 'alert', iconType: 'warn', actions: [{ label: 'Close', kind: 'secondary', value: false }, { label: 'Open prompt', kind: 'primary', value: true }], cancelValue: false }).then(v => { if (v) { if (!thumbState.prompt) thumbState.prompt = buildThumbPrompt(thumbState); renderPromptBox(); promptBox.scrollIntoView({ block: 'start', behavior: 'smooth' }); } });
      } finally { genCtl = null; }
    }
    let genCtl = null;
    function renderResult(dataUrl, note) {
      if (!resultEl) return;
      resultEl.style.display = ''; resultEl.innerHTML = '';
      const img = h('img', { src: dataUrl, alt: 'Generated thumbnail', style: 'width:100%;border-radius:12px;display:block' });
      resultEl.append(
        h('div', { class: 'row' }, h('div', { class: 'grow t-head', text: 'Your thumbnail' }), h('span', { class: 'badge ok' }, 'AI generated')),
        img,
        note ? h('div', { class: 't-cap muted', text: note }) : null,
        h('div', { class: 'row', style: 'flex-wrap:wrap;gap:6px;margin-top:8px' },
          h('button', { class: 'btn primary sm', onclick: async () => { try { const blob = await (await fetch(dataUrl)).blob(); const r = await U.download(blob, 'MemiCut-thumbnail-' + Date.now() + '.png'); AIScreens.saved(r, U.isApp() ? 'Thumbnail saved to gallery (Pictures/MemiCut)' : 'Thumbnail saved'); } catch (e) { UI.toast('Could not save image: ' + e.message, { type: 'err' }); } } }, ic('download', 'sm'), 'Download PNG'),
          h('button', { class: 'btn secondary sm', onclick: async () => { if (params.projectId) { if (await setProjectCover(params.projectId, dataUrl)) UI.toast('Set as project cover ✓', { type: 'ok' }); } else await pickProjectForCover(dataUrl); } }, ic('image', 'sm'), 'Set as project cover'),
          h('button', { class: 'btn secondary sm', onclick: () => { const m = thumbState.generated; if (m && m.hash) Nav.go('photo', { hash: m.hash }); else UI.toast('Thumbnail media missing', { type: 'warn' }); } }, ic('brush', 'sm'), 'Edit in Photo Editor'),
          h('button', { class: 'btn ghost sm', onclick: () => { if (thumbState.prompt) { renderPromptBox(); generateImage(); } else { thumbState.prompt = buildThumbPrompt(thumbState); renderPromptBox(); generateImage(); } } }, ic('refresh', 'sm'), 'Regenerate')));
    }
    return { el, mount() { render(); if (thumbState.generated && thumbState.generated.hash && !thumbState.generated.dataUrl) { (async () => { try { const blob = await Media.blob(thumbState.generated.hash); if (blob) { thumbState.generated.dataUrl = await blobToDataUrl(blob); renderResult(thumbState.generated.dataUrl, thumbState.generated.note || ''); } } catch (e) { } })(); } if (!thumbState.title) setTimeout(() => { const el2 = body.querySelector('input[aria-label="Video title"]'); if (el2) el2.focus(); }, 250); } };
  });

  /* =================================================================
     PHOTO EDITOR — standalone photo studio (both editions)
     Core: crop/ratio, rotate/flip, adjust, filters, effects, text/stickers,
     Remove BG + Change BG, auto enhance, upscale, collage, templates.
     Full (Memi Motion): portrait retouch, clone/heal eraser, AI photo edits.
     ================================================================= */
  const PHOTO_FILTERS = {
    none: { name: 'Original', css: '', sw: '#64748B' },
    warm: { name: 'Warm', css: 'sepia(0.22) saturate(1.18) brightness(1.03)', sw: '#F59E0B' },
    cool: { name: 'Cool', css: 'saturate(1.06) hue-rotate(12deg) brightness(1.02)', sw: '#38BDF8' },
    teal_orange: { name: 'Teal × Orange', css: 'sepia(0.18) saturate(1.25) contrast(1.08) hue-rotate(-8deg)', sw: '#2BA39B' },
    bw: { name: 'B&W', css: 'grayscale(1) contrast(1.15)', sw: '#D4D4D8' },
    vintage: { name: 'Vintage', css: 'sepia(0.45) saturate(0.82) contrast(0.95) brightness(1.04)', sw: '#B08968' },
    moody: { name: 'Moody', css: 'saturate(0.78) contrast(1.14) brightness(0.94)', sw: '#4B4E63' },
    vivid: { name: 'Vivid', css: 'saturate(1.42) contrast(1.1) brightness(1.02)', sw: '#2563EB' },
    cinematic: { name: 'Cinematic', css: 'sepia(0.12) saturate(0.95) contrast(1.2) brightness(0.97)', sw: '#1F6F78' },
    fresh: { name: 'Fresh', css: 'saturate(1.16) brightness(1.06) contrast(1.03)', sw: '#86EFAC' },
    retro: { name: 'Retro Film', css: 'sepia(0.32) saturate(1.05) contrast(1.06) hue-rotate(-6deg)', sw: '#D6B58A' },
    anime: { name: 'Anime Pop', css: 'saturate(1.38) contrast(1.16) brightness(1.05)', sw: '#F472B6' },
    hdr: { name: 'HDR Punch', css: 'saturate(1.24) contrast(1.32)', sw: '#22D3EE' },
    noir: { name: 'Noir', css: 'grayscale(1) contrast(1.42) brightness(0.96)', sw: '#9CA3AF' },
  };
  const PHOTO_FX = [
    { id: 'none', name: 'None' }, { id: 'glow', name: 'Soft Glow' }, { id: 'dream', name: 'Dream Blur' }, { id: 'vignette', name: 'Vignette' },
    { id: 'grain', name: 'Film Grain' }, { id: 'leak', name: 'Light Leak' }, { id: 'neon', name: 'Neon Edge' }, { id: 'retro', name: 'Retro Fade' },
  ];
  const PHOTO_TXT_STYLES = [['plain', 'Plain'], ['outline', 'Outline'], ['neon', 'Neon'], ['gradient', 'Gradient'], ['3d', '3D'], ['comic', 'Comic'], ['curved', 'Curved']];
  const PHOTO_TXT_FONTS = [['poppins', 'Poppins'], ['anton', 'Anton'], ['montserrat', 'Montserrat'], ['bebas-neue', 'Bebas'], ['mukta', 'Mukta'], ['oswald', 'Oswald'], ['bangers', 'Bangers']];
  const PHOTO_EMOJI = ['🔥', '💥', '⚡', '😱', '😎', '🤯', '💀', '👊', '🗡️', '✨', '💫', '❤️', '⭐', '✅', '❗', '💯', '👑', '🎯', '🚀', '🌙', '🌸', '☄️', '🐉', '🦊', '😈', '😂', '😭', '🤔', '👀', '💢', '💨', '🌀', '📢', '🎬', '📌', '⚔️'];

  function newPhotoProject(srcMeta, hash) {
    return {
      id: U.uid('ph'), type: 'photo', name: 'Photo', srcHash: hash, origHash: hash, srcW: srcMeta.w, srcH: srcMeta.h,
      crop: { x: 0, y: 0, w: 1, h: 1 }, rot: 0, flipH: false, flipV: false,
      adjust: { bri: 0, con: 0, sat: 0, exp: 0, temp: 0, tint: 0, vib: 0, sharp: 0 },
      filter: 'none', fx: { id: 'none', amount: 50 },
      bg: { removed: false, type: 'none', color: '#FFFFFF', blur: 18, hash: null },
      retouch: { smooth: 0, brighten: 0, denoise: 0 }, heal: [], layers: [], createdAt: Date.now(), updatedAt: Date.now(), upscaled: 1,
    };
  }
  function photoOutDims(p) {
    // logical crop dims after rotation (source px)
    const cw = Math.max(1, p.srcW * p.crop.w), ch = Math.max(1, p.srcH * p.crop.h);
    return p.rot % 2 ? { w: Math.round(ch), h: Math.round(cw) } : { w: Math.round(cw), h: Math.round(ch) };
  }
  function photoCssFilter(p) {
    const a = p.adjust;
    const parts = [];
    const br = 1 + (a.bri || 0) + (a.exp || 0) * 0.8; parts.push('brightness(' + U.clamp(br, 0.05, 3).toFixed(3) + ')');
    parts.push('contrast(' + U.clamp(1 + (a.con || 0), 0.05, 3).toFixed(3) + ')');
    parts.push('saturate(' + U.clamp(1 + (a.sat || 0) + (a.vib || 0) * 0.5, 0, 3).toFixed(3) + ')');
    const f = PHOTO_FILTERS[p.filter]; if (f && f.css) parts.push(f.css);
    else if (PHOTO_CC_CSS[p.filter]) parts.push(PHOTO_CC_CSS[p.filter]);
    return parts.join(' ');
  }
  let _grainPat = null;
  function grainPattern() {
    if (_grainPat) return _grainPat;
    const c = U.canvas(128, 128), x = c.getContext('2d'), id = x.createImageData(128, 128), r = U.mulberry32(7);
    for (let i = 0; i < 128 * 128; i++) { const v = 128 + (r() - 0.5) * 70; id.data[i * 4] = id.data[i * 4 + 1] = id.data[i * 4 + 2] = v; id.data[i * 4 + 3] = 255; }
    x.putImageData(id, 0, 0); _grainPat = c; return c;
  }
  async function drawPhotoBase(p, maxSide) {
    const src = await Media.bitmap(p.srcHash); if (!src) throw new Error('Photo is missing. Choose the photo again.');
    const sw = src.width || src.naturalWidth, sh = src.height || src.naturalHeight;
    const c = p.crop;
    const sx = Math.max(0, c.x * sw), sy = Math.max(0, c.y * sh), scw = Math.max(1, c.w * sw), sch = Math.max(1, c.h * sh);
    const od = p.rot % 2 ? { w: sch, h: scw } : { w: scw, h: sch };
    const sc = Math.min(1, maxSide / Math.max(od.w, od.h));
    const W = Math.max(2, Math.round(od.w * sc)), H = Math.max(2, Math.round(od.h * sc));
    const uW = p.rot % 2 ? H : W, uH = p.rot % 2 ? W : H;
    // crop + flip
    const tmp = U.canvas(uW, uH), tx = tmp.getContext('2d'); tx.imageSmoothingQuality = 'high';
    tx.save(); if (p.flipH) { tx.translate(uW, 0); tx.scale(-1, 1); } if (p.flipV) { tx.translate(0, uH); tx.scale(1, -1); }
    tx.drawImage(src, sx, sy, scw, sch, 0, 0, uW, uH); tx.restore();
    // rotate into base
    const base = U.canvas(W, H), bx = base.getContext('2d'); bx.imageSmoothingQuality = 'high';
    bx.save(); bx.translate(W / 2, H / 2); bx.rotate((p.rot || 0) * Math.PI / 2); bx.drawImage(tmp, -uW / 2, -uH / 2); bx.restore();
    // css filter adjustments
    const adj = U.canvas(W, H), ax = adj.getContext('2d');
    const fstr = photoCssFilter(p);
    ax.filter = fstr || 'none'; ax.drawImage(base, 0, 0); ax.filter = 'none';
    return { canvas: adj, W, H };
  }
  async function photoPixelPass(canvas, p, W, H) {
    const a = p.adjust, rt = p.retouch || {};
    const need = a.temp || a.tint || a.sharp || rt.smooth || rt.brighten || rt.denoise;
    if (!need) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const img = ctx.getImageData(0, 0, W, H); const d = img.data, orig = new Uint8ClampedArray(d);
    let blurD = null;
    if ((rt.smooth || rt.denoise)) {
      const bc = U.canvas(W, H), bx = bc.getContext('2d', { willReadFrequently: true });
      bx.filter = 'blur(' + Math.max(1, Math.min(W, H) * 0.006).toFixed(1) + 'px)'; bx.drawImage(canvas, 0, 0); bx.filter = 'none';
      blurD = bx.getImageData(0, 0, W, H).data;
    }
    const temp = (a.temp || 0) * 28, tint = (a.tint || 0) * 20, vib = a.vib || 0, sharp = (a.sharp || 0) * 2.2;
    const sm = (rt.smooth || 0) * 0.62, dn = (rt.denoise || 0) * 0.5, br = (rt.brighten || 0) * 22;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4; let r = orig[i], g = orig[i + 1], b = orig[i + 2], al = orig[i + 3];
        if (temp || tint) { r += temp; b -= temp; g += tint; }
        if (vib) { const l = 0.2126 * r + 0.7152 * g + 0.0722 * b, mx = Math.max(r, g, b), mn = Math.min(r, g, b); const k = 1 + vib * (1 - (mx - mn) / 255); r = l + (r - l) * k; g = l + (g - l) * k; b = l + (b - l) * k; }
        if (blurD) {
          const bi = i; const isSkin = r > g && g > b && r > 55 ? 1 : 0.18;
          if (sm) { const k = sm * isSkin; r += (blurD[bi] - r) * k; g += (blurD[bi + 1] - g) * k; b += (blurD[bi + 2] - b) * k; }
          if (dn) { r += (blurD[bi] - r) * dn; g += (blurD[bi + 1] - g) * dn; b += (blurD[bi + 2] - b) * dn; }
        }
        if (br) { r += br; g += br; b += br; }
        if (sharp) {
          let nr = 0, ng = 0, nb = 0, k = 0;
          if (x > 0) { const j = i - 4; nr += orig[j]; ng += orig[j + 1]; nb += orig[j + 2]; k++; }
          if (x < W - 1) { const j = i + 4; nr += orig[j]; ng += orig[j + 1]; nb += orig[j + 2]; k++; }
          if (y > 0) { const j = i - W * 4; nr += orig[j]; ng += orig[j + 1]; nb += orig[j + 2]; k++; }
          if (y < H - 1) { const j = i + W * 4; nr += orig[j]; ng += orig[j + 1]; nb += orig[j + 2]; k++; }
          if (k) { r += (r - nr / k) * sharp; g += (g - ng / k) * sharp; b += (b - nb / k) * sharp; }
        }
        d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = al;
      }
    }
    ctx.putImageData(img, 0, 0);
  }
  async function photoPaintBg(ctx, p, W, H) {
    const bg = p.bg || {};
    if (bg.type === 'color') { ctx.fillStyle = bg.color || '#FFFFFF'; ctx.fillRect(0, 0, W, H); }
    else if (bg.type === 'image' && bg.hash) { const b = await Media.bitmap(bg.hash); if (b) Media.drawCover(ctx, b, 0, 0, W, H); }
    else if (bg.type === 'blur' && p.origHash) {
      const b = await Media.bitmap(p.origHash); if (b) { ctx.save(); ctx.filter = 'blur(' + Math.max(2, (bg.blur || 18) * W / 1080).toFixed(1) + 'px)'; const m = (bg.blur || 18) * W / 1080; ctx.drawImage(b, -m, -m, W + 2 * m, H + 2 * m); ctx.restore(); }
    }
  }
  async function drawPhotoLayers(ctx, p, W, H) {
    const S = Math.min(W, H);
    for (const l of p.layers || []) {
      ctx.save(); ctx.globalAlpha = l.op === undefined ? 1 : l.op;
      const x = l.x * W, y = l.y * H;
      if (l.type === 'sticker') {
        ctx.translate(x, y); ctx.rotate((l.rot || 0) * Math.PI / 180); ctx.font = Math.round((l.size || 0.2) * S) + 'px "Apple Color Emoji","Noto Color Emoji","Segoe UI Emoji",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = S * 0.02; ctx.shadowOffsetY = S * 0.008; ctx.fillText(l.str || '🔥', 0, 0);
      } else {
        try { await Fonts.ensure(l.font || 'poppins'); } catch (e) { }
        const fam = ((Cat.FONTS[l.font || 'poppins'] || Cat.FONTS.poppins).family) + ', Poppins, sans-serif';
        const size = Math.max(8, (l.size || 0.1) * S), weight = l.weight || 800, style = l.style || 'plain', text = String(l.str || 'Text');
        ctx.font = `${weight} ${size}px ${fam}`; ctx.textAlign = l.align || 'center'; ctx.textBaseline = 'middle';
        ctx.translate(x, y); ctx.rotate((l.rot || 0) * Math.PI / 180);
        const color = l.color || '#FFFFFF', strokeC = l.strokeColor || '#0B1220', strokeW = Math.max(1, size * 0.07);
        if (style === 'comic') { const w = ctx.measureText(text).width + size * 0.7, hh = size * 1.45; ctx.fillStyle = color; ctx.strokeStyle = '#0B1220'; ctx.lineWidth = Math.max(2, size * 0.05); ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(-w / 2, -hh / 2, w, hh, size * 0.22); else ctx.rect(-w / 2, -hh / 2, w, hh); ctx.fill(); if (ctx.roundRect) ctx.stroke(); ctx.fillStyle = l.accent || '#0B1220'; ctx.fillText(text, 0, size * 0.03); ctx.restore(); continue; }
        if (style === 'curved') {
          const rad = Math.max(size * 1.6, ctx.measureText(text).width / Math.max(0.3, Math.PI * 0.9)); const chars = Array.from(text); const total = chars.length;
          ctx.fillStyle = color; ctx.strokeStyle = strokeC; ctx.lineWidth = strokeW * 0.7; ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = size * 0.1;
          // draw along an arc centered above
          let idx = 0; const spacing = Math.min(size * 0.85, ctx.measureText(text).width / Math.max(1, total) * 1.02);
          const start = -((total - 1) * spacing / 2) / rad;
          chars.forEach(ch => { const ang = start + idx * spacing / rad; ctx.save(); ctx.translate(Math.sin(ang) * rad, rad - Math.cos(ang) * rad); ctx.rotate(ang); if (strokeW > 0.5) ctx.strokeText(ch, 0, 0); ctx.fillText(ch, 0, 0); ctx.restore(); idx++; });
          ctx.restore(); continue;
        }
        const drawFill = (fill) => { ctx.fillStyle = fill; }, drawStroke = (lw) => { if (lw > 0.3) { ctx.lineJoin = 'round'; ctx.strokeStyle = strokeC; ctx.lineWidth = lw; ctx.strokeText(text, 0, 0); } };
        if (style === 'neon') {
          ctx.shadowColor = color; ctx.shadowBlur = size * 0.55;
          for (let k = 0; k < 2; k++) { ctx.fillStyle = color; ctx.fillText(text, 0, 0); }
          ctx.shadowBlur = size * 0.14; ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = Math.max(1, size * 0.03); ctx.strokeText(text, 0, 0);
          ctx.shadowBlur = 0; ctx.fillStyle = '#FFFFFF'; ctx.fillText(text, 0, 0);
        } else if (style === 'neon' && false) { /* handled above */ }
        else {
          if (style === '3d') { ctx.fillStyle = l.accent || '#F43F5E'; const depth = Math.max(2, Math.round(size * 0.06)); for (let k = depth; k >= 1; k--) ctx.fillText(text, k, k); }
          if (style === 'comic') { }
          ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = size * 0.12; ctx.shadowOffsetY = size * 0.055;
          if (style === 'outline') { drawStroke(strokeW * 2.2); ctx.shadowBlur = 0; }
          else if (style !== 'plain' && style !== 'gradient' && style !== '3d') drawStroke(0);
          let fill = color;
          if (style === 'gradient') { const grad = ctx.createLinearGradient(-ctx.measureText(text).width / 2, -size * 0.6, ctx.measureText(text).width / 2, size * 0.6); grad.addColorStop(0, color); grad.addColorStop(1, l.accent || '#22D3EE'); fill = grad; if (strokeW > 0.3) { ctx.shadowBlur = 0; drawStroke(strokeW * 0.8); } }
          ctx.fillStyle = fill; ctx.fillText(text, 0, 0);
        }
      }
      ctx.restore();
    }
  }
  async function photoApplyFx(canvas, p, W, H) {
    const fx = p.fx || { id: 'none', amount: 50 }; const amt = (fx.amount === undefined ? 50 : fx.amount) / 100; const id = fx.id || 'none';
    if (id === 'none') return;
    const ctx = canvas.getContext('2d');
    if (id === 'dream' || id === 'glow') {
      const bc = U.canvas(W, H), bx = bc.getContext('2d');
      bx.filter = 'blur(' + (id === 'dream' ? 10 * amt : 6 * amt) + 'px) brightness(1.08)'; bx.drawImage(canvas, 0, 0); bx.filter = 'none';
      ctx.save(); ctx.globalCompositeOperation = id === 'glow' ? 'screen' : 'source-over'; ctx.globalAlpha = id === 'dream' ? 0.6 * amt : 0.5 * amt; ctx.drawImage(bc, 0, 0); ctx.restore();
      if (id === 'dream') { ctx.save(); ctx.filter = 'blur(' + (5 * amt) + 'px)'; ctx.globalAlpha = 0.35; ctx.drawImage(canvas, 0, 0); ctx.restore(); }
    } else if (id === 'vignette') {
      const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.75);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,' + (0.75 * amt + 0.05) + ')'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    } else if (id === 'grain') {
      ctx.save(); ctx.globalAlpha = 0.16 + amt * 0.35; ctx.globalCompositeOperation = 'overlay'; ctx.fillStyle = ctx.createPattern(grainPattern(), 'repeat'); ctx.fillRect(0, 0, W, H); ctx.restore();
    } else if (id === 'leak') {
      ctx.save(); ctx.globalCompositeOperation = 'screen'; const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, 'rgba(255,145,60,' + (0.55 * amt) + ')'); g.addColorStop(0.45, 'rgba(255,60,90,' + (0.22 * amt) + ')'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
    } else if (id === 'neon') {
      ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = 0.18 + 0.3 * amt; ctx.fillStyle = '#22D3EE'; ctx.fillRect(0, 0, W, H); ctx.restore();
    } else if (id === 'retro') {
      ctx.save(); ctx.globalCompositeOperation = 'soft-light'; ctx.globalAlpha = 0.55 * amt; ctx.fillStyle = '#F59E0B'; ctx.fillRect(0, 0, W, H); ctx.restore();
      ctx.fillStyle = 'rgba(0,0,0,' + (0.25 * amt) + ')'; ctx.fillRect(0, 0, W, H * 0.04); ctx.fillRect(0, H * 0.96, W, H * 0.04);
    }
  }
  async function photoApplyHeal(ctx, p, W, H) {
    if (!p.heal || !p.heal.length) return;
    const snap = U.canvas(W, H); snap.getContext('2d').drawImage(ctx.canvas, 0, 0);
    let blurSnap = null;
    const blurCanvas = () => {
      if (blurSnap) return blurSnap;
      blurSnap = U.canvas(W, H); const bx = blurSnap.getContext('2d');
      bx.filter = 'blur(' + Math.max(2, Math.min(W, H) * 0.012).toFixed(1) + 'px)'; bx.drawImage(snap, 0, 0); bx.filter = 'none';
      return blurSnap;
    };
    for (const st of p.heal) {
      const r = Math.max(4, (st.size || 0.05) * Math.min(W, H) / 2);
      const useBlur = st.mode === 'blur';
      const dx = useBlur ? 0 : (st.dx || 0) * W, dy = useBlur ? 0 : (st.dy || 0) * H;
      const srcSnap = useBlur ? blurCanvas() : snap;
      const pts = st.pts || []; let prev = null;
      for (const pt of pts) {
        const x = pt.x * W, y = pt.y * H;
        const steps = prev ? Math.max(1, Math.ceil(Math.hypot(x - prev.x, y - prev.y) / Math.max(2, r * 0.35))) : 1;
        for (let s = 0; s < steps; s++) {
          const t = steps === 1 ? 1 : (s + 1) / steps, cx = prev ? prev.x + (x - prev.x) * t : x, cy = prev ? prev.y + (y - prev.y) * t : y;
          const stamp = U.canvas(Math.ceil(r * 2), Math.ceil(r * 2)), sx2 = stamp.getContext('2d');
          sx2.drawImage(srcSnap, cx - r + dx, cy - r + dy, r * 2, r * 2, 0, 0, r * 2, r * 2);
          sx2.globalCompositeOperation = 'destination-in';
          const g = sx2.createRadialGradient(r, r, r * 0.45, r, r, r); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); sx2.fillStyle = g; sx2.beginPath(); sx2.arc(r, r, r, 0, 7); sx2.fill();
          ctx.drawImage(stamp, cx - r, cy - r);
        }
        prev = { x, y };
      }
    }
  }
  async function renderPhoto(p, opts = {}) {
    const maxSide = opts.maxSide || 1600;
    const { canvas: adj, W, H } = await drawPhotoBase(p, maxSide);
    await photoPixelPass(adj, p, W, H);
    await photoApplyFx(adj, p, W, H);
    const out = U.canvas(W, H), ctx = out.getContext('2d');
    await photoPaintBg(ctx, p, W, H);
    ctx.drawImage(adj, 0, 0);
    await photoApplyHeal(ctx, p, W, H);
    await drawPhotoLayers(ctx, p, W, H);
    return out;
  }
  async function savePhotoProject(p, thumbUrl) {
    p.updatedAt = Date.now();
    const idxRec = { id: p.id, name: p.name, updatedAt: p.updatedAt, w: photoOutDims(p).w, h: photoOutDims(p).h, thumb: thumbUrl || null };
    await DB.put('lib', 'photo:' + p.id, JSON.parse(JSON.stringify(p, (k, v) => (k.startsWith('_') ? undefined : v))));
    // thumbnails should not be persisted in project; keep separate index
    await DB.put('lib', 'photoIdx:' + p.id, idxRec);
  }
  async function autoEnhancePhoto(p) {
    // histogram-based auto exposure/contrast/colour using low-res rendered base
    const c = await renderPhoto(Object.assign({}, p, { adjust: { bri: 0, con: 0, sat: 0, exp: 0, temp: 0, tint: 0, vib: 0, sharp: 0 }, filter: 'none', fx: { id: 'none' }, layers: [], heal: [], retouch: { smooth: 0, brighten: 0, denoise: 0 } }), { maxSide: 480 });
    const ctx = c.getContext('2d', { willReadFrequently: true }), d = ctx.getImageData(0, 0, c.width, c.height).data;
    let sum = 0, sum2 = 0, n = 0, rs = 0, gs = 0, bs = 0, satSum = 0;
    for (let i = 0; i < d.length; i += 16) { const r = d[i], g = d[i + 1], b = d[i + 2]; const l = 0.2126 * r + 0.7152 * g + 0.0722 * b; sum += l; sum2 += l * l; n++; rs += r; gs += g; bs += b; satSum += Math.max(r, g, b) - Math.min(r, g, b); }
    const mean = sum / n / 255, std = Math.sqrt(Math.max(0, sum2 / n / (255 * 255) - mean * mean));
    p.adjust.exp = U.clamp((0.48 - mean) * 0.85, -0.35, 0.45);
    p.adjust.con = U.clamp((0.23 - std) * 1.4, -0.15, 0.35);
    const avgSat = satSum / n / 255; p.adjust.vib = avgSat < 0.16 ? 0.22 : avgSat > 0.4 ? 0.05 : 0.12;
    p.adjust.sharp = 0.22; p.adjust.bri = 0.02;
    const diff = (rs - bs) / n; if (Math.abs(diff) > 14) p.adjust.temp = U.clamp(-diff / 180, -0.25, 0.25);
    p.adjust.sat = 0.05; p.filter = p.filter && p.filter !== 'none' ? p.filter : 'fresh';
    p.fx = { id: p.fx && p.fx.id !== 'none' ? p.fx.id : 'glow', amount: p.fx && p.fx.id !== 'none' ? p.fx.amount : 25 };
  }
  async function photoToBlob(canvas, mime = 'image/png', q = 0.93) { return await U.canvasToBlob(canvas, mime, q); }

  Nav.register('photo', (params = {}) => {
    let p = null, tool = 'crop', selLayer = null, busy = false;
    let previewCanvas = null, stageWrap = null, controlsEl = null, toolsEl = null, statusEl = null;
    let brush = { active: false, mode: 'clone', size: 0.09, dx: 0.08, dy: 0.02, drawing: false, pts: [] };
    let renderTimer = 0, saveTimer = 0, alive = true;
    const el = h('div', null, UI.topbar('Photo Editor', { right: h('button', { class: 'btn primary sm', onclick: exportPhoto }, ic('download', 'sm'), 'Save') }), h('div', { class: 'scroll', id: 'photoScroll' }));
    const scroll = el.querySelector('.scroll');
    function photoDims() { return p ? photoOutDims(p) : { w: 1, h: 1 }; }
    function scheduleRender() { if (renderTimer) return; renderTimer = setTimeout(async () => { renderTimer = 0; if (!alive || !p) return; try { const c = await renderPhoto(p, { maxSide: 1200 }); if (!alive) return; if (previewCanvas && c) { previewCanvas.width = c.width; previewCanvas.height = c.height; const x = previewCanvas.getContext('2d'); x.clearRect(0, 0, c.width, c.height); x.drawImage(c, 0, 0); } updateStatus(); } catch (e) { console.warn('photo render', e); } }, 70); }
    function scheduleSave() { if (saveTimer) clearTimeout(saveTimer); saveTimer = setTimeout(async () => { if (!p) return; try { const c = await renderPhoto(p, { maxSide: 360 }); const th = c.toDataURL('image/jpeg', 0.72); await savePhotoProject(p, th); } catch (e) { } }, 700); }
    function changed() { scheduleRender(); scheduleSave(); }
    function updateStatus() { if (!statusEl || !p) return; const d = photoDims(); statusEl.textContent = d.w + '×' + d.h + ' · ' + (p.layers || []).length + ' layers' + (p.bg.removed ? ' · BG removed' : ''); }
    function rerenderControls() { renderControls(); }
    function markDirty() { changed(); }

    /* ---------- landing (no photo open) ---------- */
    async function showLanding() {
      el.querySelector('.topbar .title').textContent = 'Photo Editor';
      scroll.innerHTML = '';
      const recent = (await DB.list('lib', 'photoIdx:')).map(x => x.value).filter(Boolean).sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 12);
      U.append(scroll, [
        h('div', { class: 'v3-hero' }, h('div', { class: 'ic-wrap' }, ic('brush', 'sm')), h('div', { class: 'grow' }, h('h3', { text: 'Photo Editor' }), h('p', { text: LITE ? 'Clean photo studio — crop, adjust, filters, effects, text, auto enhance, remove BG, stickers & collage. Works offline.' : 'Edit photos like CapCut / InShot / PicsArt — crop, filters, text, remove BG, enhance, retouch, collage & AI edits. Also works offline.' }))),
        h('div', { class: 'pad', style: 'display:flex;flex-direction:column;gap:10px;padding-top:12px' },
          h('button', { class: 'btn primary block', onclick: pickImage }, ic('image', 'sm'), 'Choose photo from gallery'),
          h('div', { class: 'v3-grid2', style: 'padding:0' },
            h('button', { class: 'btn secondary', onclick: () => openCollageBuilder() }, ic('layout', 'sm'), 'Collage Maker'),
            h('button', { class: 'btn secondary', onclick: () => Nav.go('thumb') }, ic('sparkles', 'sm'), 'AI Thumbnail Maker'))),
        recent.length ? h('div', { class: 'group-h' }, 'Recent photo projects') : null,
        recent.length ? h('div', { class: 'tgrid', style: 'padding:8px 16px' }, recent.map(e => h('button', { class: 'tcard', onclick: async () => { const rec = await DB.get('lib', 'photo:' + e.id); if (rec) { p = rec; openEditor(); } } }, h('div', { class: 'tt' }, e.thumb ? h('img', { src: e.thumb, alt: '' }) : ic('image')), h('div', { class: 'tn ell', text: e.name || 'Photo' }), h('div', { class: 'tm', text: e.w + '×' + e.h })))) : null,
        h('div', { class: 't-cap muted', style: 'padding:8px 20px 24px', text: 'Photos stay only on your phone. Filters and effects use the same downloadable pack store as the video editor.' })]);
    }
    async function pickImage() {
      const fs = await U.pickFiles('image/*', false); if (!fs.length) return;
      const b = Shell.busy('Opening photo…', { progress: true });
      try { const m = await Media.importFile(fs[0], { kind: 'image' }); b.close(); p = newPhotoProject(m, m.hash); p.name = (fs[0].name || 'Photo').replace(/\.[^.]+$/, '').slice(0, 30); await openEditor(); }
      catch (e) { b.close(); UI.alert('Could not open photo', e.message || 'Try JPG or PNG.', 'alert', 'err'); }
    }
    async function loadHashPhoto(hash, name) {
      const m = await Media.get(hash); if (!m || m.kind !== 'image') { UI.toast('Photo not found', { type: 'err' }); return; }
      p = newPhotoProject(m, hash); p.name = name || m.name || 'Photo'; await openEditor();
    }
    async function openEditor() {
      el.querySelector('.topbar .title').textContent = p.name || 'Photo Editor';
      scroll.innerHTML = '';
      stageWrap = h('div', { class: 'photo-stage' });
      previewCanvas = h('canvas', { 'aria-label': 'Photo preview' });
      stageWrap.appendChild(previewCanvas);
      statusEl = h('div', { class: 't-cap muted', style: 'text-align:center;padding:4px 16px' });
      toolsEl = h('div', { class: 'photo-bar' });
      controlsEl = h('div', { class: 'col', style: 'gap:10px;padding:4px 16px 28px' });
      scroll.append(stageWrap, statusEl, toolsEl, controlsEl);
      bindPhotoStage();
      renderTools(); renderControls(); scheduleRender();
    }
    function renderTools() {
      if (!toolsEl) return;
      const primary = [['crop', 'Crop', 'ratio'], ['adjust', 'Adjust', 'sliders'], ['filters', 'Filters', 'palette'], ['effects', 'Effects', 'effects'], ['text', 'Text', 'text'], ['bg', 'BG', 'wand'], ['enhance', 'Enhance', 'zap']];
      const extra = [['stickers', 'Stickers', 'smile'], ['collage', 'Collage', 'layout'], ['templates', 'Canvas sizes', 'phone']];
      if (!LITE) extra.push(['retouch', 'Retouch', 'brush'], ['erase', 'Eraser', 'eraser'], ['ai', 'AI Edit', 'sparkles']);
      toolsEl.innerHTML = '';
      primary.forEach(([id, name, icon]) => toolsEl.appendChild(h('button', { class: 'photo-tool' + (tool === id ? ' on' : ''), onclick: () => { tool = id; if (id !== 'erase') brush.active = false; renderTools(); renderControls(); } }, ic(icon, 'sm'), h('span', { text: name }))));
      toolsEl.appendChild(h('button', { class: 'photo-tool' + (extra.some(x => x[0] === tool) ? ' on' : ''), onclick: () => {
        const grid = h('div', { class: 'more-sheet-grid' });
        extra.forEach(([id, name, icon]) => grid.appendChild(h('button', { class: 'more-sheet-btn' + (tool === id ? ' on' : ''), onclick: () => { sh.close(); tool = id; if (id !== 'erase') brush.active = false; renderTools(); renderControls(); } }, ic(icon, 'sm'), h('span', { text: name }))));
        const sh = UI.sheet({ title: 'More photo tools', body: h('div', { class: 'col', style: 'gap:6px' }, h('div', { class: 't-cap muted', text: 'Stickers, collage, canvas sizes' + (LITE ? '' : ', retouch, eraser and AI edits') + '.' }), grid) });
      } }, ic('moreh', 'sm'), h('span', { text: 'More' })));
    }
    function imgSize() { const d = photoDims(); return { w: d.w, h: d.h }; }
    function setAdjust(key, v) { p.adjust[key] = v / 100; markDirty(); }
    function sliderRow(name, min, max, step, unit, get, set) {
      return UI.slider({ name, min, max, step, unit, value: get(), onInput: (v) => { set(v); }, onEnd: () => { scheduleSave(); } });
    }
    function renderControls() {
      if (!controlsEl || !p) return;
      controlsEl.innerHTML = '';
      const c = controlsEl;
      const resetA = () => { p.adjust = { bri: 0, con: 0, sat: 0, exp: 0, temp: 0, tint: 0, vib: 0, sharp: 0 }; rerenderControls(); markDirty(); };
      if (tool === 'crop') {
        const ratioBtns = [['Free', null], ['Original', p.srcW / p.srcH], ['1:1', 1], ['4:5', 4 / 5], ['9:16', 9 / 16], ['16:9', 16 / 9], ['3:4', 3 / 4], ['4:3', 4 / 3]];
        const chips = h('div', { class: 'chips', style: 'padding:2px 0;flex-wrap:wrap' });
        ratioBtns.forEach(([lab, ratio]) => chips.appendChild(h('button', { class: 'chip', onclick: () => {
          if (ratio === null) return;
          // set centred crop with target aspect in source space
          const sw = p.srcW, sh = p.srcH; let cw, ch, w = 1, h = 1;
          const srcRatio = sw / sh; if (ratio > srcRatio) { w = 1; h = srcRatio / ratio; } else { h = 1; w = ratio / srcRatio; }
          p.crop = { x: (1 - w) / 2, y: (1 - h) / 2, w, h }; markDirty(); rerenderControls();
        } }, lab)));
        c.append(h('div', { class: 't-head', text: 'Crop & Fit' }), chips,
          h('div', { class: 'row', style: 'flex-wrap:wrap' },
            h('button', { class: 'btn secondary sm', onclick: () => { p.rot = (p.rot + 1) % 4; markDirty(); } }, ic('rotate', 'sm'), 'Rotate 90°'),
            h('button', { class: 'btn secondary sm', onclick: () => { p.flipH = !p.flipH; markDirty(); } }, ic('replace', 'sm'), 'Flip H'),
            h('button', { class: 'btn secondary sm', onclick: () => { p.flipV = !p.flipV; markDirty(); } }, ic('replace', 'sm'), 'Flip V'),
            h('button', { class: 'btn ghost sm', onclick: () => { p.crop = { x: 0, y: 0, w: 1, h: 1 }; p.rot = 0; p.flipH = p.flipV = false; markDirty(); rerenderControls(); } }, ic('refresh', 'sm'), 'Reset')),
          sliderRow('Crop X', 0, 80, 1, '%', () => Math.round(p.crop.x * 100), (v) => { p.crop.x = Math.min(1 - p.crop.w, v / 100); markDirty(); }),
          sliderRow('Crop Y', 0, 80, 1, '%', () => Math.round(p.crop.y * 100), (v) => { p.crop.y = Math.min(1 - p.crop.h, v / 100); markDirty(); }),
          sliderRow('Crop width', 10, 100, 1, '%', () => Math.round(p.crop.w * 100), (v) => { p.crop.w = U.clamp(v / 100, 0.1, 1); p.crop.x = Math.min(p.crop.x, 1 - p.crop.w); markDirty(); }),
          sliderRow('Crop height', 10, 100, 1, '%', () => Math.round(p.crop.h * 100), (v) => { p.crop.h = U.clamp(v / 100, 0.1, 1); p.crop.y = Math.min(p.crop.y, 1 - p.crop.h); markDirty(); }),
          h('div', { class: 't-cap muted', text: 'Tip: pick a ratio for YouTube 16:9, Reels 9:16, Insta 4:5 or square 1:1, then adjust crop sliders. Drag selected text on photo to move it.' }));
      } else if (tool === 'adjust') {
        c.append(h('div', { class: 'row' }, h('div', { class: 'grow t-head', text: 'Adjust' }), h('button', { class: 'btn ghost sm', onclick: resetA }, ic('refresh', 'sm'), 'Reset')));
        const rows = [['bri', 'Brightness'], ['con', 'Contrast'], ['sat', 'Saturation'], ['exp', 'Exposure'], ['temp', 'Temperature'], ['tint', 'Tint'], ['vib', 'Vibrance'], ['sharp', 'Sharpen']];
        rows.forEach(([k, name]) => c.appendChild(sliderRow(name, -100, 100, 1, '', () => Math.round((p.adjust[k] || 0) * 100), (v) => setAdjust(k, v))));
        if (p.adjust.sharp < 0) p.adjust.sharp = 0;
      } else if (tool === 'filters') {
        c.append(h('div', { class: 't-head', text: 'Filters' }));
        const grid = h('div', { class: 'chips', style: 'padding:2px 0;flex-wrap:wrap' });
        Object.keys(PHOTO_FILTERS).forEach(k => grid.appendChild(h('button', { class: 'chip' + (p.filter === k ? ' on' : ''), onclick: () => { p.filter = k; markDirty(); rerenderControls(); } }, h('i', { class: 'sw', style: { background: PHOTO_FILTERS[k].sw } }), PHOTO_FILTERS[k].name)));
        c.append(grid, h('div', { class: 't-cap muted', text: 'Filters marked with a dot use the downloadable CapCut filter pack in video editing. Photo filters work offline.' }));
        Object.keys(CAP_FILTERS).forEach(k => grid.appendChild(h('button', { class: 'chip' + (p.filter === k ? ' on' : ''), onclick: async () => { if (!packUsable('capcut_filters')) { const ok = await promptPackForFilter(k); if (!ok) return; } p.filter = k; markDirty(); rerenderControls(); } }, h('i', { class: 'sw', style: { background: CAP_FILTERS[k].sw || '#22D3EE' } }), CAP_FILTERS[k].name)));
      } else if (tool === 'effects') {
        c.append(h('div', { class: 't-head', text: 'Photo effects' }), UI.chips(PHOTO_FX.map(f => ({ value: f.id, label: f.name })), p.fx.id, (v) => { p.fx.id = v; if (p.fx.amount === undefined) p.fx.amount = 55; markDirty(); rerenderControls(); }, { style: 'padding:2px 0;flex-wrap:wrap' }));
        if (p.fx.id !== 'none') c.appendChild(sliderRow('Effect amount', 0, 100, 1, '%', () => Math.round(p.fx.amount === undefined ? 55 : p.fx.amount), (v) => { p.fx.amount = v; markDirty(); }));
      } else if (tool === 'text' || tool === 'stickers' || tool === 'layers') {
        renderTextControls(c, tool);
      } else if (tool === 'bg') {
        c.append(h('div', { class: 't-head', text: 'Background remover & Change BG' }),
          h('div', { class: 'row', style: 'flex-wrap:wrap' },
            h('button', { class: 'btn primary sm', disabled: p.bg.removed, onclick: async () => {
              const b = Shell.busy('Removing background…', { progress: true, text: 'Loading AI engine…' });
              try {
                const bmp = await Media.bitmap(p.srcHash); const src = Tools.fitCanvas(bmp, 1400);
                const mask = await Tools.removeBg(src, (s) => b.set(0.35, s === 'run' ? 'Finding subject…' : s === 'model' ? 'Preparing model…' : 'Working…'));
                const cut = U.canvas(src.width, src.height), cx = cut.getContext('2d'); cx.drawImage(src, 0, 0); cx.globalCompositeOperation = 'destination-in'; cx.drawImage(mask, 0, 0, cut.width, cut.height);
                const cm = await Tools.toMedia(cut, 'cutout-bg.png');
                b.set(0.85, 'Saving cutout…');
                p.origHash = p.origHash || p.srcHash; p.srcHash = cm.hash; p.srcW = src.width; p.srcH = src.height; p.crop = { x: 0, y: 0, w: 1, h: 1 }; p.bg.removed = true; if (p.bg.type === 'none') p.bg.type = 'color';
                b.close(); UI.toast('Background removed — choose a new BG below ✓', { type: 'ok' }); markDirty(); rerenderControls();
              } catch (e) { b.close(); UI.alert('BG remove failed', e.message || 'Could not remove background.', 'alert', 'err'); }
            } }, ic('wand', 'sm'), p.bg.removed ? 'Background removed ✓' : 'Remove BG (offline AI)'),
            h('button', { class: 'btn secondary sm', onclick: async () => {
              if (!p.origHash) return; p.srcHash = p.origHash; const m = await Media.get(p.origHash); if (m) { p.srcW = m.w; p.srcH = m.h; } p.bg = { removed: false, type: 'none', color: '#FFFFFF', blur: 18, hash: null }; markDirty(); rerenderControls();
            } }, ic('refresh', 'sm'), 'Restore original')),
          UI.field('Change background', UI.chips([{ value: 'none', label: 'Transparent / original' }, { value: 'color', label: 'Colour' }, { value: 'blur', label: 'Blur original' }, { value: 'image', label: 'Photo' }], p.bg.type, async (v) => {
            if (v === 'image') { const fs = await U.pickFiles('image/*', false); if (!fs.length) return; try { const m = await Media.importFile(fs[0], { kind: 'image' }); p.bg.hash = m.hash; } catch (e) { UI.toast(e.message, { type: 'err' }); return; } }
            p.bg.type = v; markDirty(); rerenderControls();
          }, { style: 'padding:2px 0;flex-wrap:wrap' })),
          p.bg.type === 'color' ? UI.colorRow(p.bg.color || '#FFFFFF', (v) => { p.bg.color = v; markDirty(); }, Cat.BG_SWATCHES) : null,
          p.bg.type === 'blur' ? sliderRow('Blur', 2, 50, 1, 'px', () => p.bg.blur || 18, (v) => { p.bg.blur = v; markDirty(); }) : null,
          h('div', { class: 't-cap muted', text: 'Remove BG works on people, products, anime characters & pets. Save as PNG to keep transparency.' }));
      } else if (tool === 'enhance') {
        c.append(h('div', { class: 't-head', text: 'Auto Enhance & Quality' }),
          h('button', { class: 'btn primary block', onclick: async () => { const b = Shell.busy('Enhancing photo…'); try { await autoEnhancePhoto(p); b.close(); UI.toast('Auto Enhance applied ✓', { type: 'ok' }); markDirty(); rerenderControls(); } catch (e) { b.close(); UI.toast('Enhance failed: ' + e.message, { type: 'err' }); } } }, ic('zap', 'sm'), 'Auto Enhance (brightness, contrast, colour + sharpen)'),
          h('div', { class: 'row', style: 'flex-wrap:wrap' },
            h('button', { class: 'btn secondary sm', onclick: () => { p.filter = 'hdr'; p.adjust.contrast = 0.2; p.adjust.sat = 0.15; p.adjust.sharp = 0.35; p.fx = { id: 'glow', amount: 25 }; markDirty(); rerenderControls(); } }, 'Crisp HDR'),
            h('button', { class: 'btn secondary sm', onclick: () => { p.adjust = Object.assign({}, p.adjust, { bri: 0.02, con: 0.05, sat: 0.05, exp: 0.08, temp: 0.08, sharp: 0.1 }); p.retouch.smooth = Math.max(p.retouch.smooth, 25); markDirty(); rerenderControls(); } }, 'Soft Portrait'),
            h('button', { class: 'btn secondary sm', onclick: () => { p.adjust.sat = 0.25; p.adjust.con = 0.15; p.adjust.sharp = 0.3; p.fx = { id: 'glow', amount: 35 }; markDirty(); rerenderControls(); } }, 'Anime Pop')),
          LITE ? h('div', { class: 't-cap muted', text: 'AI Upscale (ESRGAN) is included in Memi Motion. Auto Enhance works offline in Lite.' }) : h('div', null,
            h('div', { class: 't-head', style: 'margin-top:4px', text: 'Upscale / AI UHD (offline)' }),
            h('div', { class: 'row', style: 'flex-wrap:wrap' },
              h('button', { class: 'btn secondary sm', onclick: () => upscalePhoto(2) }, ic('upscale', 'sm'), 'Upscale ×2'),
              h('button', { class: 'btn secondary sm', onclick: () => upscalePhoto(4) }, ic('upscale', 'sm'), 'Upscale ×4'),
              h('button', { class: 'btn ghost sm', onclick: () => Nav.go('upscale', { hash: p.srcHash, layerId: null }) }, 'Advance upscaler')),
            h('div', { class: 't-cap muted', text: 'Upscale runs ESRGAN on-device. ×4 can take a little time on old phones. Use Auto Enhance first for instant improvement.' })));
      } else if (tool === 'retouch' && !LITE) {
        c.append(h('div', { class: 't-head', text: 'Portrait Retouch (Wink-style)' }),
          sliderRow('Skin smooth', 0, 100, 1, '%', () => Math.round(p.retouch.smooth * 100), (v) => { p.retouch.smooth = v / 100; markDirty(); }),
          sliderRow('Brighten', 0, 100, 1, '%', () => Math.round(p.retouch.brighten * 100), (v) => { p.retouch.brighten = v / 100; markDirty(); }),
          sliderRow('Denoise', 0, 100, 1, '%', () => Math.round(p.retouch.denoise * 100), (v) => { p.retouch.denoise = v / 100; markDirty(); }),
          sliderRow('Sharpen', 0, 100, 1, '%', () => Math.round(p.adjust.sharp * 100), (v) => { p.adjust.sharp = v / 100; markDirty(); }),
          h('div', { class: 't-cap muted', text: 'Skin smoothing is edge-aware: it mainly softens skin tones and keeps eyes, hair and background crisp. Teeth/under-eye brighten via Brighten slider; tap Eraser for blemish/spot heal.' }),
          h('div', { class: 'row' }, h('button', { class: 'btn secondary sm', onclick: () => { p.retouch = { smooth: 0, brighten: 0, denoise: 0 }; markDirty(); rerenderControls(); } }, ic('refresh', 'sm'), 'Reset retouch')));
      } else if (tool === 'erase' && !LITE) {
        renderEraseControls(c);
      } else if (tool === 'ai' && !LITE) {
        renderAiPhotoControls(c);
      } else if (tool === 'collage') {
        c.append(h('div', { class: 't-head', text: 'Collage Maker' }), h('div', { class: 't-cap muted', text: 'Combine 2–9 photos into a clean grid collage, then edit it here.' }), h('button', { class: 'btn primary block', onclick: () => openCollageBuilder() }, ic('layout', 'sm'), 'Open Collage Maker'));
      } else if (tool === 'templates') {
        c.append(h('div', { class: 't-head', text: 'Sizes & Templates' }), h('div', { class: 'chips', style: 'padding:2px 0;flex-wrap:wrap' },
          [['YouTube Thumbnail 16:9', 16 / 9, 'YOUR TITLE'], ['Instagram Post 1:1', 1, 'NEW POST'], ['Instagram Story 9:16', 9 / 16, 'STORY'], ['Reels / Shorts 9:16', 9 / 16, 'HOOK'], ['Meme 1:1', 1, 'TOP TEXT\nBOTTOM TEXT']].map(([name, ratio, starter]) => h('button', { class: 'chip', onclick: () => applyPhotoTemplate(ratio, starter, name) }, name))),
          h('div', { class: 't-cap muted', text: 'Templates set the crop ratio and add starter text layers you can edit with Text tool.' }));
      } else {
        // hide advanced tool in Lite with upgrade note
        c.append(h('div', { class: 't-head', text: 'Available in Memi Motion' }), h('div', { class: 't-cap muted', text: 'Portrait Retouch, Clone Eraser & AI Photo Edits are advanced photo features included in Memi Motion (full app). Core Photo Editor, Auto Enhance, filters, text & collage work in both apps.' }));
      }
    }
    function addTextLayer(str, style = 'outline', size = 0.12, y = 0.5) {
      const l = { id: U.uid('pt'), type: 'text', str: str || 'Your title', x: 0.5, y, size, color: '#FFFFFF', accent: '#22D3EE', strokeColor: '#0B1220', font: 'poppins', weight: 800, style, rot: 0, op: 1 };
      p.layers.push(l); selLayer = l.id; markDirty(); rerenderControls(); return l;
    }
    function selPLayer() { return (p.layers || []).find(l => l.id === selLayer) || null; }
    function renderTextControls(c, mode) {
      if (mode === 'stickers') {
        c.append(h('div', { class: 't-head', text: 'Stickers' }));
        const grid = h('div', { class: 'toolgrid', style: 'padding:0;background:none' });
        PHOTO_EMOJI.concat(packUsable('stickers_extra') ? ['💫', '🌀', '🩸', '⚔️', '🛡️', '🦋', '🌊', '🌋', '🎭', '🎨', '🎵', '🔱', '📱', '💻', '🎮', '🏆', '🥇', '🎯', '💎', '🧿', '🪄', '🍥', '🌸', '❄️', '☄️', '🌙'] : []).forEach(e => grid.appendChild(h('button', { onclick: () => { const l = { id: U.uid('pt'), type: 'sticker', str: e, x: 0.5, y: 0.5, size: 0.22, rot: 0, op: 1 }; p.layers.push(l); selLayer = l.id; markDirty(); rerenderControls(); } }, h('span', { style: 'font-size:28px;line-height:34px' }, e))));
        c.append(grid, h('div', { class: 't-cap muted', text: 'Tap a sticker to add at centre. Drag it on the photo to move, rotate/size in the panel below.' }));
      }
      if (mode !== 'layers') {
        c.append(h('div', { class: 'row', style: 'flex-wrap:wrap' },
          h('button', { class: 'btn primary sm', onclick: () => { addTextLayer('Your text', 'outline'); } }, ic('plus', 'sm'), 'Add text'),
          h('button', { class: 'btn secondary sm', onclick: () => { addTextLayer('ANIME EDIT', 'gradient', 0.14, 0.2); } }, 'Title preset'),
          h('button', { class: 'btn secondary sm', onclick: () => { addTextLayer('Wait for it…', 'comic', 0.09, 0.82); } }, 'Caption preset')));
      }
      c.append(h('div', { class: 't-head', text: 'Layers (' + (p.layers || []).length + ')' }));
      if (!p.layers.length) { c.append(h('div', { class: 't-cap muted', text: 'No text or sticker layers yet. Add text or a sticker above.' })); return; }
      const list = h('div', { class: 'card list' });
      p.layers.slice().reverse().forEach(l => list.appendChild(h('button', { class: 'li' + (selLayer === l.id ? ' sel' : ''), style: 'width:100%;text-align:left', onclick: () => { selLayer = l.id; brush.active = false; rerenderControls(); scheduleRender(); } },
        h('div', { class: 'li-ic' }, ic(l.type === 'sticker' ? 'smile' : 'text', 'sm')), h('div', { class: 'grow', style: 'min-width:0' }, h('div', { class: 'li-t ell', text: l.type === 'sticker' ? l.str : l.str }), h('div', { class: 'li-s', text: (l.type === 'sticker' ? 'Sticker' : 'Text · ' + (l.style || 'plain')) + ' · ' + Math.round((l.size || 0.1) * 100) + '%' })))));
      c.appendChild(list);
      const l = selPLayer(); if (!l) return;
      if (l.type === 'text') {
        const inp = h('input', { class: 'input', value: l.str, maxlength: 90, 'aria-label': 'Text content' });
        inp.addEventListener('input', () => { l.str = inp.value; markDirty(); });
        c.append(UI.field('Text', inp), UI.field('Style', UI.chips(PHOTO_TXT_STYLES.map(([v, lab]) => ({ value: v, label: lab })), l.style || 'plain', (v) => { l.style = v; markDirty(); rerenderControls(); }, { style: 'padding:2px 0;flex-wrap:wrap' })),
          UI.field('Font', UI.chips(PHOTO_TXT_FONTS.map(([v, lab]) => ({ value: v, label: lab })), l.font || 'poppins', (v) => { l.font = v; markDirty(); }, { style: 'padding:2px 0;flex-wrap:wrap' })));
        const colRow = UI.colorRow(l.color || '#FFFFFF', (v) => { l.color = v; markDirty(); });
        c.append(UI.field('Text colour', colRow));
        c.append(UI.field('Accent colour (gradient / 3D / comic)', UI.colorRow(l.accent || '#22D3EE', (v) => { l.accent = v; markDirty(); })));
        c.append(sliderRow('Size', 3, 45, 1, '%', () => Math.round((l.size || 0.12) * 100), (v) => { l.size = v / 100; markDirty(); }),
          sliderRow('Rotation', -180, 180, 1, '°', () => Math.round(l.rot || 0), (v) => { l.rot = v; markDirty(); }),
          sliderRow('Opacity', 10, 100, 1, '%', () => Math.round((l.op === undefined ? 1 : l.op) * 100), (v) => { l.op = v / 100; markDirty(); }));
        if ((l.style || '') === 'outline' || (l.style || '') === 'plain') c.append(sliderRow('Stroke weight', 0, 30, 1, '', () => l.sw === undefined ? 70 : Math.round(l.sw * 100), (v) => { l.sw = v / 100; markDirty(); }));
      } else {
        c.append(sliderRow('Size', 5, 60, 1, '%', () => Math.round((l.size || 0.22) * 100), (v) => { l.size = v / 100; markDirty(); }),
          sliderRow('Rotation', -180, 180, 1, '°', () => Math.round(l.rot || 0), (v) => { l.rot = v; markDirty(); }),
          sliderRow('Opacity', 10, 100, 1, '%', () => Math.round((l.op === undefined ? 1 : l.op) * 100), (v) => { l.op = v / 100; markDirty(); }));
      }
      c.append(sliderRow('Position X', 0, 100, 1, '%', () => Math.round(l.x * 100), (v) => { l.x = v / 100; markDirty(); }),
        sliderRow('Position Y', 0, 100, 1, '%', () => Math.round(l.y * 100), (v) => { l.y = v / 100; markDirty(); }),
        h('div', { class: 'row', style: 'flex-wrap:wrap' },
          h('button', { class: 'btn secondary sm', onclick: () => { const cl = U.clone(l); cl.id = U.uid('pt'); cl.x = Math.min(0.95, cl.x + 0.04); cl.y = Math.min(0.95, cl.y + 0.04); p.layers.push(cl); selLayer = cl.id; markDirty(); rerenderControls(); } }, ic('dup', 'sm'), 'Duplicate'),
          h('button', { class: 'btn ghost sm', onclick: () => { const i = p.layers.findIndex(x => x.id === l.id); if (i > 0) { p.layers.splice(i - 1, 0, p.layers.splice(i, 1)[0]); markDirty(); rerenderControls(); } } }, ic('up', 'sm'), 'Bring forward'),
          h('button', { class: 'btn ghost sm', style: 'color:var(--error)', onclick: () => { p.layers = p.layers.filter(x => x.id !== l.id); selLayer = null; markDirty(); rerenderControls(); } }, ic('trash', 'sm'), 'Delete')));
    }
    function renderEraseControls(c) {
      brush.active = true;
      c.append(h('div', { class: 't-head', text: 'Object Eraser — Clone / Heal brush (offline)' }),
        h('div', { class: 't-cap muted', text: 'Brush over a spot in the photo. The brush copies pixels from the offset source point to hide the object — like a healing clone stamp. Adjust brush size and source offset, then paint on the preview.' }),
        UI.chips([{ value: 'clone', label: 'Clone / Heal' }, { value: 'blur', label: 'Blur spot' }], brush.mode, (v) => { brush.mode = v; }, { style: 'padding:2px 0' }),
        sliderRow('Brush size', 2, 30, 1, '%', () => Math.round(brush.size * 100), (v) => { brush.size = v / 100; }),
        sliderRow('Source offset X', -40, 40, 1, '%', () => Math.round(brush.dx * 100), (v) => { brush.dx = v / 100; }),
        sliderRow('Source offset Y', -40, 40, 1, '%', () => Math.round(brush.dy * 100), (v) => { brush.dy = v / 100; }),
        h('div', { class: 'row', style: 'flex-wrap:wrap' },
          h('button', { class: 'btn secondary sm', onclick: () => { if (p.heal.length) p.heal.pop(); markDirty(); } }, ic('undo', 'sm'), 'Undo stroke'),
          h('button', { class: 'btn ghost sm', onclick: () => { p.heal = []; markDirty(); } }, ic('trash', 'sm'), 'Clear strokes'),
          h('button', { class: 'btn primary sm', onclick: () => { if (p.heal.length) { tool = 'ai'; rerenderControls(); } else UI.toast('Paint over an object first, or use AI Edit for a text prompt.', { ms: 2000 }); } }, ic('sparkles', 'sm'), 'AI Object Remove')));
      c.append(h('div', { class: 't-cap muted', text: 'Tip: for a clean result, sample from nearby skin/background with offset X/Y and paint in small strokes.' }));
    }
    function renderAiPhotoControls(c) {
      const inp = h('textarea', { class: 'input', rows: 3, maxlength: 400, placeholder: 'e.g. Remove the watermark on the right / Replace background with a sunset beach / Expand sky / Make it cinematic…', 'aria-label': 'AI photo instruction' });
      const promptChips = h('div', { class: 'chips', style: 'flex-wrap:wrap;padding:2px 0' });
      [['Remove object', 'Remove the distracting object/person I describe and fill the area naturally'], ['Replace background', 'Replace the background with a beautiful clean background matching the subject lighting'], ['Expand image', 'Extend the image naturally to fill the frame with more scene, keeping the main subject'], ['Enhance', 'Enhance the photo: sharper detail, better lighting and colour, natural skin, no artifacts'], ['Restyle anime', 'Restyle the whole image as a high-detail anime illustration, keep composition and colours']].forEach(([lab, pr]) => promptChips.appendChild(h('button', { class: 'chip', onclick: () => { inp.value = pr; } }, lab)));
      const btn = h('button', { class: 'btn primary block', onclick: async () => {
        const text = inp.value.trim(); if (text.length < 4) { UI.toast('Describe what you want AI to change.', { type: 'warn' }); return; }
        const b = Shell.busy('Editing photo with Gemini…', { progress: true, text: 'Sending image + instruction…' }); b.set(0.2);
        try {
          const c = await renderPhoto(Object.assign({}, p, { fx: { id: 'none', amount: 0 }, layers: [] }), { maxSide: 1024 });
          const blob = await photoToBlob(c, 'image/jpeg', 0.9); const b64 = await U.blobToB64(blob);
          const r = await aiImageRequest([{ text: text + '. Return the edited image only, same aspect ratio 16:9 if possible, no text or watermark added.' }, { inline_data: { mime_type: 'image/jpeg', data: b64 } }]);
          b.set(0.85, 'Saving AI photo…');
          const meta = await Media.importFile(new File([r.blob], 'ai-photo-edit-' + Date.now() + '.png', { type: r.blob.type || 'image/png' }), { kind: 'image' });
          p.origHash = p.srcHash; p.srcHash = meta.hash; p.srcW = meta.w; p.srcH = meta.h; p.crop = { x: 0, y: 0, w: 1, h: 1 }; p.rot = 0; p.flipH = p.flipV = false; p.heal = []; p.bg.removed = false;
          p.layers = p.layers || []; p.aiEdits = p.aiEdits || []; p.aiEdits.push(text.slice(0, 100));
          b.close(); UI.toast('AI edit applied ✓', { type: 'ok' }); markDirty(); rerenderControls();
        } catch (e) { b.close(); UI.alert('AI edit didn\'t work', (e.message || 'Direct AI edit unavailable.') + '\n\nOffline tools still work: Enhance, BG Remove/Change, Retouch, Eraser, filters, text and collage.', 'alert', 'warn'); }
      } }, ic('sparkles', 'sm'), 'Generate AI edit (own Gemini key)');
      c.append(h('div', { class: 't-head', text: 'AI Photo Edits (Gemini, own key)' }), h('div', { class: 't-cap muted', text: 'Object remove, background replace, expand image, enhance or restyle. Your photo is sent to Google Gemini only when you tap Generate. If your key or free quota can\'t create images, use the offline tools.' }), UI.field('What should change?', inp), promptChips, btn);
      if (p.aiEdits && p.aiEdits.length) c.append(h('div', { class: 't-cap muted', text: 'Previous AI edits: ' + p.aiEdits.slice(-3).join(' · ') }));
    }
    /* ---------- stage interaction: drag selected layer / erase brush ---------- */
    function bindPhotoStage() {
      let drag = null;
      const toNorm = (e) => { const r = previewCanvas.getBoundingClientRect(); return { x: U.clamp((e.clientX - r.left) / r.width, 0, 1), y: U.clamp((e.clientY - r.top) / r.height, 0, 1) }; };
      stageWrap.addEventListener('pointerdown', (e) => {
        if (!p) return; const pt = toNorm(e);
        if (tool === 'erase' && !LITE) {
          brush.drawing = true; brush.pts = [pt]; try { stageWrap.setPointerCapture(e.pointerId); } catch (er) { }
          const st = { pts: [pt], dx: brush.dx, dy: brush.dy, size: brush.size, mode: brush.mode }; p.heal.push(st); brush.cur = st; markDirty(); return;
        }
        // select topmost layer hit
        const S = Math.min(imgSize().w, imgSize().h); const layers = (p.layers || []).slice().reverse();
        for (const l of layers) {
          if (l.type === 'sticker' || l.type === 'text') {
            const dx = (pt.x - l.x) * imgSize().w, dy = (pt.y - l.y) * imgSize().h;
            if (Math.abs(dx) < (imgSize().w * Math.max(0.15, (l.size || 0.15))) && Math.abs(dy) < (imgSize().h * 0.18)) {
              selLayer = l.id; drag = { id: l.id, ox: l.x - pt.x, oy: l.y - pt.y }; try { stageWrap.setPointerCapture(e.pointerId); } catch (er) { } rerenderControls(); scheduleRender(); return;
            }
          }
        }
      });
      stageWrap.addEventListener('pointermove', (e) => {
        if (!p) return; const pt = toNorm(e);
        if (brush.drawing && brush.cur) { brush.cur.pts.push(pt); markDirty(); return; }
        if (drag) { const l = p.layers.find(x => x.id === drag.id); if (l) { l.x = U.clamp(pt.x + drag.ox, 0, 1); l.y = U.clamp(pt.y + drag.oy, 0, 1); markDirty(); } }
      });
      const up = () => { brush.drawing = false; brush.cur = null; if (drag) { drag = null; rerenderControls(); } };
      stageWrap.addEventListener('pointerup', up); stageWrap.addEventListener('pointercancel', up);
    }
    async function upscalePhoto(scale) {
      const b = Shell.busy('Upscaling ×' + scale + '…', { progress: true, text: 'Loading upscaler model…' });
      try {
        const srcC = await renderPhoto(p, { maxSide: scale === 4 ? 1000 : 1800 });
        const out = await Tools.upscale(srcC, scale, (f) => b.set(Math.max(0.15, f), 'Upscaling… ' + Math.round(f * 100) + '%'));
        b.set(0.92, 'Saving upscaled photo…');
        const meta = await Tools.toMedia(out, 'upscaled-photo.png');
        p.origHash = p.srcHash; p.srcHash = meta.hash; p.srcW = meta.w; p.srcH = meta.h; p.crop = { x: 0, y: 0, w: 1, h: 1 }; p.rot = 0; p.flipH = p.flipV = false; p.heal = []; p.upscaled = (p.upscaled || 1) * scale; p.bg.removed = Tools.hasAlpha(out);
        b.close(); UI.toast('Upscaled to ' + meta.w + '×' + meta.h + ' ✓', { type: 'ok' }); markDirty(); rerenderControls();
      } catch (e) { b.close(); UI.alert('Upscale failed', e.message || 'Upscaler not available on this device.', 'alert', 'err'); }
    }
    function applyPhotoTemplate(ratio, starter, name) {
      const sw = p.srcW, sh = p.srcH, srcRatio = sw / sh; let w = 1, h = 1;
      if (ratio > srcRatio) { w = 1; h = srcRatio / ratio; } else { h = 1; w = ratio / srcRatio; }
      p.crop = { x: (1 - w) / 2, y: (1 - h) / 2, w, h };
      if (!p.layers.some(l => l.str === starter)) { const l = addTextLayer(starter, 'outline', name.includes('Story') || name.includes('Reels') ? 0.075 : 0.11, name.includes('YouTube') ? 0.18 : 0.5); l.y = name.includes('YouTube') ? 0.18 : 0.5; }
      markDirty(); UI.toast(name + ' template applied', { type: 'ok' }); tool = 'text'; renderTools(); renderControls();
    }
    async function exportPhoto() {
      if (!p) return;
      const choice = await UI.dialog({ title: 'Save photo', text: 'Choose format. PNG keeps transparency after Remove BG. JPG is smaller. Export up to 4K.', icon: 'download', actions: [{ label: 'Cancel', kind: 'secondary', value: null }, { label: 'JPG', kind: 'secondary', value: 'jpg' }, { label: 'PNG', kind: 'primary', value: 'png' }], cancelValue: null });
      if (!choice) return;
      const b = Shell.busy('Exporting photo…', { progress: true, text: 'Rendering at full quality…' });
      try {
        const c = await renderPhoto(p, { maxSide: 4096 });
        b.set(0.7, 'Encoding…');
        const mime = choice === 'png' ? 'image/png' : 'image/jpeg';
        const blob = await photoToBlob(c, mime, 0.94);
        const name = Crea.safeName(p.name || 'Photo') + (choice === 'png' ? '.png' : '.jpg');
        b.set(0.9, 'Saving…');
        const r = await U.download(blob, name);
        b.close();
        AIScreens.saved(r, U.isApp() ? 'Photo saved to gallery (Pictures/MemiCut)' : 'Photo saved: ' + name);
        Diag.add('photo', 'Exported photo', name + ' ' + c.width + 'x' + c.height);
      } catch (e) { b.close(); UI.alert('Photo export failed', e.message || 'Could not render this photo.', 'alert', 'err'); }
    }
    const offs = [];
    return {
      el,
      async mount() {
        alive = true;
        try {
          if (params.id) { const rec = await DB.get('lib', 'photo:' + params.id); if (rec) { p = rec; if (!Array.isArray(p.heal)) p.heal = []; openEditor(); return; } }
          if (params.hash) { await loadHashPhoto(params.hash, params.name); return; }
          await showLanding();
        } catch (e) { UI.alert('Photo Editor error', e.message || 'Could not open.', 'alert', 'err'); showLanding(); }
      },
      unmount() { alive = false; clearTimeout(renderTimer); clearTimeout(saveTimer); offs.forEach(f => { try { f(); } catch (e) { } }); },
    };
  });

  /* ---------- Collage builder (used by Photo Editor & Home) ---------- */
  function openCollageBuilder() {
    let photos = [], layout = '2x2', gap = 14, radius = 18, bg = '#05070C', ratio = '1:1';
    const body = h('div', { class: 'col', style: 'gap:12px' });
    const sh = UI.sheet({ title: 'Collage Maker', body, footer: null });
    const preview = h('div', { class: 'thumb-prev', style: 'max-width:320px;margin:0 auto;aspect-ratio:1/1' });
    const drawPreview = () => {
      const n = Math.max(2, photos.length || 4), cols = layout === '1x2' || layout === '1x3' || layout === '1x4' ? 1 : layout === '3x1' || layout === '4x1' ? n : Math.ceil(Math.sqrt(n));
      const rows = Math.ceil(n / cols);
      preview.innerHTML = `<div style="width:100%;height:100%;background:${bg};display:grid;grid-template-columns:repeat(${cols},1fr);grid-template-rows:repeat(${rows},1fr);gap:${gap / 4}px;padding:${gap / 4}px;box-sizing:border-box">${photos.slice(0, 9).map(pm => `<div style="border-radius:${radius / 3}px;overflow:hidden;background:#111827">${pm.thumb ? `<img src="${pm.thumb}" style="width:100%;height:100%;object-fit:cover">` : ''}</div>`).join('') || '<div style="grid-column:1/-1;display:flex;align-items:center;justify-content:center;color:#B7C4D9;font-size:12px">Add photos</div>'}</div>`;
    };
    const render = async () => {
      body.innerHTML = '';
      body.append(h('div', { class: 't-cap muted', text: 'Choose 2–9 photos. They fill the grid automatically. Then edit the collage in Photo Editor.' }), preview,
        h('div', { class: 'row', style: 'flex-wrap:wrap' },
          h('button', { class: 'btn secondary sm', onclick: async () => { const fs = await U.pickFiles('image/*', true); if (!fs.length) return; const b = Shell.busy('Importing photos…'); try { for (const f of fs.slice(0, 9 - photos.length)) { const m = await Media.importFile(f, { kind: 'image' }); const th = await Media.thumb(m.hash, 200); photos.push({ hash: m.hash, thumb: th }); } b.close(); drawPreview(); render(); } catch (e) { b.close(); UI.toast(e.message, { type: 'err' }); } } }, ic('plus', 'sm'), 'Add photos (' + photos.length + ')'),
          photos.length ? h('button', { class: 'btn ghost sm', onclick: () => { photos = []; drawPreview(); render(); } }, ic('trash', 'sm'), 'Clear') : null),
        UI.field('Grid', UI.chips([{ value: '2x1', label: '2 side' }, { value: '1x2', label: '2 stack' }, { value: '2x2', label: '2×2' }, { value: '3x1', label: '3 side' }, { value: '1x3', label: '3 stack' }, { value: '3x2', label: '3×2' }, { value: '2x3', label: '2×3' }], layout, (v) => { layout = v; drawPreview(); }, { style: 'padding:2px 0;flex-wrap:wrap' })),
        UI.field('Canvas', UI.chips([{ value: '1:1', label: 'Square 1:1' }, { value: '4:5', label: 'Insta 4:5' }, { value: '9:16', label: 'Story 9:16' }, { value: '16:9', label: 'YouTube 16:9' }], ratio, (v) => { ratio = v; drawPreview(); }, { style: 'padding:2px 0;flex-wrap:wrap' })),
        UI.field('Spacing ' + gap + 'px', UI.slider({ name: 'Spacing', min: 0, max: 50, value: gap, unit: 'px', onInput: (v) => { gap = v; drawPreview(); } })),
        UI.field('Corner radius ' + radius + 'px', UI.slider({ name: 'Radius', min: 0, max: 60, value: radius, unit: 'px', onInput: (v) => { radius = v; drawPreview(); } })),
        UI.field('Background', UI.colorRow(bg, (v) => { bg = v; drawPreview(); }, Cat.BG_SWATCHES)));
      const btn = h('button', { class: 'btn primary block' }, ic('layout', 'sm'), 'Create collage');
      body.appendChild(btn);
      btn.onclick = async () => {
        if (photos.length < 2) { UI.toast('Add at least 2 photos.', { type: 'warn' }); return; }
        const b = Shell.busy('Building collage…', { progress: true });
        try {
          const [rw, rh] = ratio.split(':').map(Number), outW = 1600, outH = Math.round(outW * rh / rw);
          const c = U.canvas(outW, outH), x = c.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, outW, outH);
          const n = photos.length, cols = layout === '1x2' || layout === '1x3' ? 1 : layout === '2x1' ? 2 : layout === '3x1' ? 3 : layout === '2x2' ? 2 : layout === '3x2' ? 3 : layout === '2x3' ? 2 : Math.ceil(Math.sqrt(n));
          const rows = Math.ceil(n / cols), cw = (outW - gap * (cols + 1)) / cols, chh = (outH - gap * (rows + 1)) / rows;
          for (let i = 0; i < n; i++) { b.set((i + 1) / (n + 1)); const bmp = await Media.bitmap(photos[i].hash); if (!bmp) continue; const cx = gap + (i % cols) * (cw + gap), cy = gap + Math.floor(i / cols) * (chh + gap); x.save(); x.beginPath(); x.roundRect(cx, cy, cw, chh, radius); x.clip(); Media.drawCover(x, bmp, cx, cy, cw, chh); x.restore(); }
          const meta = await Tools.toMedia(c, 'collage-' + Date.now() + '.png'); b.close(); sh.close();
          Nav.go('photo', { hash: meta.hash, name: 'Collage' });
        } catch (e) { b.close(); UI.alert('Collage failed', e.message || 'Could not build collage.', 'alert', 'err'); }
      };
      drawPreview();
    };
    render();
  }

  /* =================================================================
     EXPORT QUEUE — multiple exports, live progress + ETA, fast passthrough
     ================================================================= */
  const ExportQueue = (() => {
    let jobs = [];
    try { jobs = KV.get('exportQueue', []) || []; } catch (e) { jobs = []; }
    // jobs from a previous session that were mid-export become queued again
    jobs.forEach(j => { if (j.status === 'running') { j.status = 'queued'; j.progress = 0; } });
    let running = false, currentCtl = null, curId = null;
    const snapshots = new Map();   // jobId -> project clone at queue time (not persisted)
    const ev = U.emitter();
    const persist = U.debounce(() => { try { KV.set('exportQueue', jobs.map(j => { const c = Object.assign({}, j); delete c.blob; delete c.project; return c; })); } catch (e) { } }, 350);
    function list() { return jobs.slice(); }
    function add(project, opts = {}) {
      const j = { id: U.uid('exq'), pid: project.id, name: project.name || 'Project', res: opts.res || 1080, fps: opts.fps || 30, quality: opts.quality === undefined ? 1 : opts.quality, fast: opts.fast !== false, status: 'queued', progress: 0, eta: null, at: Date.now(), error: '', size: 0, passthrough: false };
      try { snapshots.set(j.id, U.clone(project)); } catch (e) { }
      jobs.push(j); persist(); ev.emit('change'); runLoop(); return j;
    }
    function remove(id) { const j = jobs.find(x => x.id === id); if (!j) return; if (j.status === 'running') { if (curId === id && currentCtl) currentCtl.abort(); return; } jobs = jobs.filter(x => x.id !== id); snapshots.delete(id); DB.del('cache', 'qres:' + id).catch(() => { }); persist(); ev.emit('change'); }
    function cancel(id) { if (curId === id && currentCtl) { currentCtl.abort(); return; } const j = jobs.find(x => x.id === id); if (j && (j.status === 'queued' || j.status === 'failed')) { j.status = 'cancelled'; persist(); ev.emit('change'); } }
    function retry(id) { const j = jobs.find(x => x.id === id); if (!j) return; j.status = 'queued'; j.progress = 0; j.error = ''; j.eta = null; persist(); ev.emit('change'); runLoop(); }
    async function result(id) { try { return await DB.get('cache', 'qres:' + id); } catch (e) { return null; } }
    async function runLoop() {
      if (running) return;
      if (!jobs.some(x => x.status === 'queued')) return;
      running = true; ev.emit('change');
      await U.keepAwake(true);
      try {
        for (;;) {
          const j = jobs.find(x => x.status === 'queued'); if (!j) break;
          curId = j.id; j.status = 'running'; j.progress = 0; j.eta = null; j.error = ''; persist(); ev.emit('change');
          try {
            if (Ed.p && Ed.p.id === j.pid && Ed.save && Ed.save.flush) { try { Ed.save.flush(); } catch (e) { } }
            const p = snapshots.get(j.id) || (Session.p && Session.p.id === j.pid ? Session.p : await Projects.load(j.pid));
            if (!p) throw new Error('Project not found.');
            currentCtl = new AbortController();
            U.exportProgress(0, (p.name || j.name || 'Project') + ' · Starting…');
            const res = await Exporter.run(p, { res: j.res, fps: j.fps, quality: j.quality, fast: j.fast, signal: currentCtl.signal, onProgress: (f, eta) => {
              j.progress = U.clamp(f, 0, 1); j.eta = eta; ev.emit('progress', j); persist();
              U.exportProgress(f, (p.name || j.name || 'Project') + (f < 1 ? ' · ' + Math.round(f * 100) + '%' : ' · Finishing…'));
            } });
            await DB.put('cache', 'qres:' + j.id, { blob: res.blob, name: res.name, at: Date.now() });
            j.status = 'done'; j.progress = 1; j.eta = 0; j.size = res.blob.size; j.passthrough = !!res.passthrough; j.name = p.name || j.name;
            snapshots.delete(j.id);
            persist(); ev.emit('change');
            U.exportDoneNotify(p.name || j.name || 'Video');
            try { UI.toast('Export ready: ' + (p.name || 'video') + ' — save it from Export Queue', { type: 'ok', ms: 3500, action: { label: 'Open', fn: () => Nav.go('exportqueue') } }); } catch (e) { }
          } catch (e) {
            if (e && e.name === 'AbortError') { j.status = 'cancelled'; j.eta = null; }
            else { j.status = 'failed'; j.error = (e && e.message) || 'Export failed'; }
            persist(); ev.emit('change');
          } finally { currentCtl = null; curId = null; }
        }
      } finally { running = false; ev.emit('change'); persist(); U.keepAwake(false); }
    }
    async function download(id) {
      const j = jobs.find(x => x.id === id); if (!j) return;
      const rec = await DB.get('cache', 'qres:' + id); if (!rec || !rec.blob) { UI.toast('Export file is missing — retry the export.', { type: 'err' }); j.status = 'failed'; ev.emit('change'); return; }
      const r = await U.download(rec.blob, rec.name || (Crea.safeName(j.name) + '.mp4'));
      AIScreens.saved(r, U.isApp() ? 'Video saved to gallery (Movies/MemiCut)' : 'Video saved: ' + (rec.name || 'video.mp4'));
    }
    return { list, add, remove, cancel, retry, result, download, runLoop, on: ev.on, isRunning: () => running, currentId: () => curId };
  })();
  function queueCurrentProject(opts = {}) {
    const p = Ed.p; if (!p) return;
    const last = KV.get('exportOpts', {});
    Ed.save && Ed.save.flush && Ed.save.flush();
    const j = ExportQueue.add(p, {
      res: opts.res || last.res || 1080,
      fps: opts.fps || last.fps || 30,
      quality: opts.quality !== undefined ? opts.quality : (last.q === undefined ? 1 : last.q),
      fast: opts.fast !== undefined ? opts.fast : last.fast !== false,
    });
    UI.toast('Added to Export Queue — it runs in the background', { type: 'ok', ms: 2400 });
    return j;
  }
  Nav.register('exportqueue', () => {
    const body = h('div', { class: 'scroll' });
    const el = h('div', null, UI.topbar('Export Queue', { right: h('button', { class: 'ibtn', 'aria-label': 'Add projects to queue', onclick: addJobsSheet }, ic('plus')) }), body, Shell.bottomNav(''));
    const offs = [];
    function render() {
      body.innerHTML = '';
      const jobs = ExportQueue.list().slice().reverse();
      body.append(h('div', { class: 'v3-hero' }, h('div', { class: 'ic-wrap' }, ic('export', 'sm')), h('div', { class: 'grow' }, h('h3', { text: 'Export Queue' }), h('p', { text: 'Queue several projects and let them export one by one. Untouched clips use smart passthrough (seconds). Background export is ON — minimize the app or lock the screen, just don\'t swipe MemiCut away from recent apps.' }))));
      if (!jobs.length) { body.appendChild(UI.empty('export', 'The queue is empty. Add one or more projects to export in the background.', h('button', { class: 'btn primary', onclick: addJobsSheet }, ic('plus'), 'Add project to queue'))); return; }
      const wrap = h('div', { class: 'col', style: 'gap:10px;padding:10px 16px 24px' });
      jobs.forEach(j => {
        const stBadge = j.status === 'done' ? h('span', { class: 'badge ok' }, 'Done') : j.status === 'running' ? h('span', { class: 'badge accent' }, Math.round((j.progress || 0) * 100) + '%') : j.status === 'failed' ? h('span', { class: 'badge red' }, 'Failed') : j.status === 'cancelled' ? h('span', { class: 'badge dim' }, 'Cancelled') : h('span', { class: 'badge dim' }, 'Queued');
        const head = h('div', { class: 'row', style: 'gap:6px' }, h('div', { class: 'p-t grow ell', text: j.name }), stBadge);
        const sub = h('div', { class: 'p-s', text: j.res + 'p · ' + j.fps + 'fps · ' + ['Small', 'Standard', 'High'][j.quality || 0] + ' · ' + (j.fast ? 'Fast' : 'Quality') + (j.eta ? ' · ~' + U.dur(j.eta) + ' left' : '') });
        const bar = j.status === 'running' ? h('div', { style: 'height:6px;border-radius:99px;background:var(--surface-3);overflow:hidden;margin-top:8px' }, h('div', { style: 'height:100%;width:' + Math.round((j.progress || 0) * 100) + '%;background:linear-gradient(90deg,var(--primary),var(--secondary))' })) : null;
        const doneInfo = j.status === 'done' && j.size ? h('div', { class: 't-cap muted', style: 'margin-top:5px', text: U.bytes(j.size) + (j.passthrough ? ' · copied without re-encoding' : '') }) : null;
        const errInfo = j.error ? h('div', { class: 'err-text', text: j.error }) : null;
        const acts = h('div', { class: 'p-act' });
        if (j.status === 'done') acts.appendChild(h('button', { class: 'btn primary sm', onclick: () => ExportQueue.download(j.id) }, ic('download', 'sm'), 'Save to phone'));
        if (j.status === 'running') acts.appendChild(h('button', { class: 'btn secondary sm', onclick: () => ExportQueue.cancel(j.id) }, 'Cancel'));
        if (j.status === 'failed' || j.status === 'cancelled') acts.appendChild(h('button', { class: 'btn secondary sm', onclick: () => ExportQueue.retry(j.id) }, ic('refresh', 'sm'), 'Retry'));
        if (j.status === 'queued') acts.appendChild(h('button', { class: 'btn ghost sm', onclick: () => ExportQueue.cancel(j.id) }, 'Remove from queue'));
        if (j.status !== 'running') acts.appendChild(h('button', { class: 'btn ghost sm', onclick: async () => { if (j.status === 'done' && !(await UI.confirm('Remove from queue?', 'The exported file in the queue will be deleted. Save it to phone first if needed.', 'Remove', true))) return; ExportQueue.remove(j.id); } }, ic('trash', 'sm'), 'Remove'));
        const growBox = h('div', { class: 'grow', style: 'min-width:0' }, head, sub, bar, doneInfo, errInfo, acts);
        const card = h('div', { class: 'pack-card' }, h('div', { class: 'p-ic' }, ic('film', 'sm')), growBox);
        wrap.appendChild(card);
      });
      body.appendChild(wrap);
    }
    function addJobsSheet() {
      const list = null;
      const projectPick = h('div', { class: 'col', style: 'gap:8px' });
      let selPid = null, res = 1080, fps = 30, q = 1, fast = true;
      const sh = UI.sheet({ title: 'Add to Export Queue', body: h('div', { class: 'col', style: 'gap:12px' }) });
      const bodyS = sh.body;
      (async () => {
        const projects = await Projects.list();
        if (!projects.length) { bodyS.appendChild(UI.empty('folder', 'No projects yet. Create one first.')); return; }
        const listEl = h('div', { class: 'card list', style: 'max-height:200px;overflow:auto' });
        projects.slice().sort((a, b) => b.updatedAt - a.updatedAt).forEach(e => {
          const b = h('button', { class: 'li', style: 'width:100%;text-align:left', onclick: () => { selPid = e.id; listEl.querySelectorAll('.li').forEach(x => x.classList.remove('sel')); b.classList.add('sel'); } }, h('div', { class: 'li-ic' }, ic('film', 'sm')), h('div', { class: 'grow', style: 'min-width:0' }, h('div', { class: 'li-t ell', text: e.name }), h('div', { class: 'li-s', text: U.dur(e.dur) + ' · ' + (e.layers || 0) + ' layers' })), ic('check', 'sm'));
          listEl.appendChild(b);
        });
        if (Ed.p) { selPid = Ed.p.id; const b = Array.from(listEl.children).find(x => x.textContent.includes(Ed.p.name)); if (b) b.classList.add('sel'); }
        const resEl = UI.chips(Cat.RESOLUTIONS.map(r => ({ value: r, label: (r === 2160 ? '4K' : r === 1440 ? '2K' : r + 'p') })), res, (v) => { res = v; }, { style: 'padding:2px 0' });
        const fpsEl = UI.chips(Cat.FPS.map(f => ({ value: f, label: f + ' fps' })), fps, (v) => { fps = v; }, { style: 'padding:2px 0' });
        const addBtn = h('button', { class: 'btn primary block', onclick: () => {
          if (!selPid) { UI.toast('Choose a project first.', { type: 'warn' }); return; }
          (async () => { const p = await Projects.load(selPid); if (!p) { UI.toast('Project missing', { type: 'err' }); return; } ExportQueue.add(p, { res, fps, quality: q, fast }); sh.close(); UI.toast('Added to Export Queue', { type: 'ok', ms: 1800 }); })();
        } }, ic('export', 'sm'), 'Add to queue');
        bodyS.append(projectPick, h('div', { class: 't-cap muted', text: 'Choose project' }), listEl, UI.field('Resolution', resEl), UI.field('Frame rate', fpsEl), UI.field('Quality', UI.seg([{ value: 0, label: 'Small' }, { value: 1, label: 'Standard' }, { value: 2, label: 'High' }], q, (v) => { q = v; })), h('div', { class: 'row', style: 'justify-content:space-between' }, h('span', { text: 'Fast export (hardware + passthrough)' }), UI.switch(fast, (v) => { fast = v; }, 'Fast export')), addBtn);
      })();
    }
    let rafT = 0;
    return { el, mount() { render(); let pend = false; offs.push(ExportQueue.on('progress', () => { if (pend) return; pend = true; requestAnimationFrame(() => { pend = false; if (Nav.current() && Nav.current().name === 'exportqueue') render(); }); })); offs.push(ExportQueue.on('change', () => { if (Nav.current() && Nav.current().name === 'exportqueue') render(); })); offs.push(Nav.on('change', (n) => { if (n === 'exportqueue') render(); })); ExportQueue.runLoop(); }, unmount() { offs.forEach(f => { try { f(); } catch (e) { } }); } };
  });

  /* =================================================================
     LEGAL PAGES — Privacy, Copyright, Community Guidelines
     ================================================================= */
  const LEGAL_DOCS = {
    privacy: { title: 'Privacy Policy', body: `MemiCut / Memi Motion is built privacy-first.\n\n1. Your videos, photos, audio and projects stay on your phone in the app's private storage. We do not upload them to any server.\n\n2. No account or login is required. We do not collect your name, email, contacts or location.\n\n3. Internet is used only for:\n• Community library sync and admin submissions (Supabase).\n• Update checks and optional OTA bundle downloads (GitHub Releases).\n• Optional Google Gemini features when YOU tap them (Idea Finder, Auto Captions, AI Thumbnail image generation, AI photo edits). Those requests go to Google using your own API key and are subject to Google's terms.\n• Opening links you choose (YouTube, Instagram, Discord, GitHub).\n\n4. Downloaded packs, prompts and CC/XML files stay on your device.\n\n5. The app asks for microphone permission only if you record a voiceover, and gallery access only when you choose files.\n\n6. You can delete projects, media, packs and caches from Settings → Storage / Store / Cache Manager at any time.\n\n7. No ads, no tracking SDKs, no selling of data.\n\nContact: join our Discord server or open an issue on GitHub (links in About).` },
    copyright: { title: 'Copyright & Content Policy', body: `Respect creators and copyright.\n\n• You are responsible for the videos, photos, music, fonts, logos and CC/XML files you import or download. Use content you own or have permission/licence to use.\n\n• Anime, movie, song and meme clips can be protected by copyright. Short transformative edits for commentary/recap may still be restricted in your country or on some platforms — check before publishing.\n\n• Alight Motion XML/CC files are community presets. MemiCut/Memi Motion is not affiliated with, endorsed by or connected to Alight Motion, CapCut, InShot, Canva, PicsArt, PixelLab, Wink, Google or YouTube. All trademarks belong to their owners.\n\n• Do not use XML/CC presets to redistribute paid packs or stolen assets. If you believe content in the community library infringes your rights, report it from the community item or tell us on Discord/GitHub with details, and the admin will review and remove it.\n\n• DMCA/copyright removal requests: contact the developer through GitHub or Discord with the item name, proof of ownership and the exact link.` },
    guidelines: { title: 'Community Guidelines', body: `Our community library shares sounds, effect/filter presets, LUTs, templates and CC presets.\n\n• Be original. Only upload your own work or content you have permission to share.\n\n• No nudity, sexual content, hate, harassment, violence threats, illegal content, malware or spam.\n\n• No other people's private information, phone numbers, emails, addresses or stolen personal media.\n\n• No copyrighted music, films, paid assets, paid fonts or leaked CC packs unless you own the rights.\n\n• Submissions go through admin review (pending → official or rejected). Admin can unpublish anything that breaks these rules.\n\n• Respect other creators. Report harmful or stolen content from the item or on Discord.\n\n• Repeated abuse can lead to submissions being blocked and content removed.` },
  };
  Nav.register('legal', (params = {}) => {
    const doc = LEGAL_DOCS[params.doc] || LEGAL_DOCS.guidelines;
    const brandHtml = LITE ? 'Memi<b>Cut</b> <span class="badge accent">Lite</span>' : 'Memi&nbsp;<b>Motion</b>';
    const body = h('div', { class: 'scroll' }, h('div', { class: 'pad', style: 'padding-top:12px' }, h('div', { class: 'wordmark', style: 'font-size:22px;margin-bottom:12px', html: brandHtml }), h('div', { class: 'card', style: 'padding:16px;margin:0' }, h('h2', { style: 'margin:0 0 10px;font-size:18px', text: doc.title }), h('p', { class: 'legal-p', text: doc.body })), h('div', { class: 't-cap muted', style: 'padding:12px 2px', text: 'Last updated: December 2026 · Applies to MemiCut Lite and Memi Motion.' })));
    const el = h('div', null, UI.topbar(doc.title, { right: h('button', { class: 'ibtn', 'aria-label': 'Copy', onclick: async () => { try { await AIScreens.copyText(doc.title + '\n\n' + doc.body); UI.toast('Copied', { type: 'ok', ms: 1000 }); } catch (e) { } } }, ic('copy')) }), body);
    return { el };
  });

  /* =================================================================
     RECAP STUDIO — Lite-focused workspace for manhwa recap & explanation videos
     ================================================================= */
  Nav.register('recap', () => {
    const body = h('div', { class: 'scroll' });
    const el = h('div', null, UI.topbar('Recap Studio'), body, Shell.bottomNav(''));
    const startProject = async (ratio, label) => {
      try {
        const p = await Projects.create({ name: 'Manhwa Recap ' + label, ratio, res: 1080, fps: 30, bg: '#000000', mode: 'simple' });
        Shell.openProject(p.id, { fresh: true });
      } catch (e) { UI.toast('Could not create project: ' + (e.message || e), { type: 'err' }); }
    };
    const row = (icon, title, sub, fn) => h('button', { class: 'li', style: 'width:100%;text-align:left', onclick: fn },
      h('div', { class: 'li-ic' }, ic(icon, 'sm')),
      h('div', { class: 'grow', style: 'min-width:0' }, h('div', { class: 'li-t', text: title }), h('div', { class: 'li-s', text: sub })),
      ic('chevr', 'sm'));
    U.append(body, [
      h('div', { class: 'v3-hero', style: 'margin-top:10px' }, h('div', { class: 'ic-wrap' }, ic('book', 'sm')), h('div', { class: 'grow' }, h('h3', { text: 'Manhwa Recap & Explanation' }), h('p', { text: 'A simple workflow for manhwa recap videos — panels to video, narration, captions, cinematic zoom, suspense effects and thumbnail.' }))),
      h('div', { class: 'pad', style: 'display:flex;flex-direction:column;gap:10px;padding-top:12px' },
        h('button', { class: 'btn primary block', onclick: () => startProject('9:16', 'Shorts') }, ic('plus', 'sm'), 'New 9:16 Recap / Shorts'),
        h('button', { class: 'btn secondary block', onclick: () => startProject('16:9', 'YouTube') }, ic('plus', 'sm'), 'New 16:9 YouTube Recap')),
      h('div', { class: 'group-h' }, 'Recap tools'),
      h('div', { class: 'card group list', style: 'margin:0 16px' },
        row('book', 'Recap Styles', 'Manhwa Recap · Manhwa Explain · Suspense · Hook Intro', () => Nav.go('quickstyle')),
        row('captions', 'Auto Captions', 'Hinglish / Hindi / English captions with 6 styles', () => AIScreens.captionsFromHub()),
        row('sparkles', 'AI Voiceover (TTS)', 'Type script → Hindi / English voiceover, offline (in editor)', async () => {
          if (Ed.p) { Ed.P.ttsVoiceover(); return; }
          const list = await Projects.list();
          if (!list.length) { UI.toast('Create a project first, then use AI Voiceover (TTS).', { type: 'warn', ms: 2600 }); return; }
          const sh = UI.sheet({ title: 'AI Voiceover — choose project', body: h('div', { class: 'col', style: 'gap:0;margin:0 -16px' }) });
          list.slice(0, 30).forEach(e => sh.body.appendChild(h('button', { class: 'li', style: 'width:100%;text-align:left', onclick: () => { sh.close(); Session.p = null; Nav.go('editor', { id: e.id, tool: 'tts' }); } }, h('div', { class: 'li-ic' }, ic('film', 'sm')), h('div', { class: 'grow', style: 'min-width:0' }, h('div', { class: 'li-t ell', text: e.name }), h('div', { class: 'li-s', text: U.dur(e.dur) + ' · ' + (e.layers || 0) + ' layers' })), ic('chevr', 'sm'))));
        }),
        row('bulb', 'Idea Finder', 'Paste your script → edit idea, effects, SFX & ready plan', () => Nav.go('idea')),
        row('wand', 'Remove BG / Change BG', 'Remove photo background offline; Chroma Key for video', () => Nav.go('bgremove')),
        row('text', 'Remove Text / Bubble', 'Erase manhwa dialogue text & speech bubbles from panels', () => Nav.go('removetext')),
        row('beat', 'Beat Sync', 'Auto-cut clips and add effects on music beats', () => AIScreens.beatsFromHub()),
        row('scissors', 'Smart Scene Cut', 'Detect scene changes in an episode and split into clips', () => Nav.go('scenecut')),
        row('sparkles', 'AI Thumbnail Maker', 'Prompt Builder + Gemini thumbnail for your recap', () => Nav.go('thumb')),
        row('brush', 'Photo Editor / Cover', 'Edit panels, covers, crops, filters & text', () => Nav.go('photo')),
        row('layout', 'Templates', 'Ready project templates and aspect ratios', () => Nav.tab('templates'))),
      h('div', { class: 'group-h' }, 'How to make a recap'),
      h('div', { class: 'card', style: 'margin:0 16px;padding:14px 16px' },
        h('div', { class: 'recap-step' }, h('b', { text: '1' }), h('span', null, 'Create a 9:16 or 16:9 recap project, then add manhwa panels / clips as photos or video.')),
        h('div', { class: 'recap-step' }, h('b', { text: '2' }), h('span', null, 'Record a voiceover or add music: tap a clip or empty timeline → Audio → Voiceover / Music.')),
        h('div', { class: 'recap-step' }, h('b', { text: '3' }), h('span', null, 'Open the clip → Effects → Recap FX (zoom, shake, film, glow, vignette) and add Animation for motion.')),
        h('div', { class: 'recap-step' }, h('b', { text: '4' }), h('span', null, 'Run Auto Captions for narration text, then apply Recap Styles → Manhwa Recap / Manhwa Explain.')),
        h('div', { class: 'recap-step' }, h('b', { text: '5' }), h('span', null, 'Export video (background export supported) and make a click-worthy thumbnail in AI Thumbnail Maker.'))),
      h('div', { class: 't-cap muted', style: 'padding:12px 20px 24px;text-align:center', text: 'MemiCut Lite is the basic recap editor. For XML/CC, Motion Lab, BG Remover, Upscaler, retouch & all packs use Memi Motion.' }),
    ]);
    return { el };
  });

  /* =================================================================
     HOME — brand-aware launcher with all v3 tools
     ================================================================= */
  function openMoreToolsHub() {
    const tiles = LITE ? [
      ['scissors', 'Smart Cut', () => Nav.go('scenecut')],
      ['export', 'Export Queue', () => Nav.go('exportqueue')],
      ['layout', 'Collage Maker', () => openCollageBuilder()],
      ['beat', 'Beat Sync', () => AIScreens.beatsFromHub()],
      ['wand', 'Remove BG', () => Nav.go('bgremove')],
      ['text', 'Remove Text', () => Nav.go('removetext')],
      ['fileimp', 'Import .crea', () => Shell.importCrea()],
      ['bulb', 'Idea Finder', () => Nav.go('idea')],
      ['globe', 'Community', () => Nav.go('community')],
      ['refresh', 'Updates', () => Nav.go('updates')],
    ] : [
      ['sparkles', 'Quick Styles', () => Nav.go('quickstyle')],
      ['export', 'Export Queue', () => Nav.go('exportqueue')],
      ['layout', 'Collage Maker', () => openCollageBuilder()],
      ['fileimp', 'Import .crea', () => Shell.importCrea()],
      ['bulb', 'Idea Finder', () => Nav.go('idea')],
      ['captions', 'Auto Captions', () => AIScreens.captionsFromHub()],
      ['wand', 'BG Remover', () => Nav.go('bgremove')],
      ['text', 'Remove Text', () => Nav.go('removetext')],
      ['upscale', 'Upscaler', () => Nav.go('upscale')],
      ['globe', 'Community', () => Nav.go('community')],
      ['refresh', 'Updates', () => Nav.go('updates')],
    ];
    const grid = h('div', { class: 'more-sheet-grid' });
    tiles.forEach(([icon, label, fn]) => grid.appendChild(h('button', { class: 'more-sheet-btn', onclick: () => { sh.close(); setTimeout(fn, 80); } }, ic(icon, 'sm'), h('span', { text: label }))));
    const sh = UI.sheet({ title: 'More tools', body: h('div', { class: 'col', style: 'gap:6px' }, h('div', { class: 't-cap muted', text: 'Secondary tools, kept out of the Home screen so it stays clean.' }), grid) });
  }

  Nav.register('home', () => {
    const scroll = h('div', { class: 'scroll' });
    const brandHtml = LITE ? 'Memi<b>Cut</b> <span class="badge" style="vertical-align:middle;margin-left:6px">Lite</span>' : 'Memi&nbsp;<b>Motion</b>';
    const el = h('div', null,
      h('div', { class: 'topbar' },
        h('div', { class: 'brand' }, logo(30), h('div', { class: 'wordmark', html: brandHtml })),
        h('button', { class: 'ibtn', 'aria-label': 'Settings', onclick: () => Nav.go('settings') }, ic('settings'))),
      scroll, Shell.bottomNav('home'));
    const banners = h('div');
    const continueWrap = h('div');
    const recent = h('div');
    const bubbles = h('div', { class: 'bubbles' });
    const tile = (icon, label, fn, hl) => h('button', { class: 'qtile' + (hl ? ' hl' : ''), onclick: fn }, h('div', { class: 'q-ic' }, ic(icon)), h('div', { class: 'q-t', text: label }));
    U.append(scroll, [
      banners,
      h('div', { class: 'home-sub', text: LITE ? 'Basic editor · Manhwa recap & explanation tools' : 'Offline video + photo studio · XML/CC · AI tools' }),
      h('button', { class: 'create-card', style: 'margin-top:8px;margin-bottom:10px', onclick: () => Shell.newProjectSheet() }, h('span', { class: 'plus' }, ic('plus')), LITE ? 'New Recap / Video Project' : 'New Video Project'),
      LITE ? h('button', { class: 'continue-card recap-cta', onclick: () => Nav.go('recap') },
        h('div', { class: 'cc-thumb' }, ic('book')),
        h('div', { class: 'grow', style: 'min-width:0' },
          h('div', { class: 'cc-kicker', text: 'MANHWA RECAP & EXPLANATION' }),
          h('div', { class: 'cc-name ell', text: 'Recap Studio' }),
          h('div', { class: 'cc-sub ell', text: 'Panels to video, captions, voiceover, quick styles & thumbnail' })),
        h('span', { class: 'cc-go', 'aria-hidden': 'true' }, ic('chevr', 'sm'))) : null,
      h('div', { class: 'quick' },
        LITE ? h('div', { style: 'display:contents' },
          tile('book', 'Recap Styles', () => Nav.go('quickstyle'), true),
          tile('layout', 'Templates', () => Nav.tab('templates')),
          tile('captions', 'Auto Captions', () => AIScreens.captionsFromHub(), true),
          tile('sparkles', 'AI Thumbnail', () => Nav.go('thumb'), true),
          tile('download', 'Effect Store', () => Nav.go('packs')),
          tile('brush', 'Photo Editor', () => Nav.go('photo'))) : h('div', { style: 'display:contents' },
          tile('layout', 'Templates', () => Nav.tab('templates')),
          tile('brush', 'Photo Editor', () => Nav.go('photo'), true),
          tile('sparkles', 'AI Thumbnail', () => Nav.go('thumb'), true),
          tile('layers', 'XML / CC', () => Nav.go('cc'), true),
          tile('download', 'Effect Store', () => Nav.go('packs')),
          tile('scissors', 'Smart Cut', () => Nav.go('scenecut')))),
      h('button', { class: 'home-more-row', onclick: openMoreToolsHub }, h('span', { class: 'hm-l' }, ic('moreh', 'sm'), 'More tools'), ic('chevr', 'sm')),
      continueWrap,
      h('div', { class: 'section-h' }, h('h2', { text: 'Recent projects' }), h('button', { class: 'link', onclick: () => Nav.tab('projects') }, 'See all')),
      recent,
      h('div', { class: 'section-h' }, h('h2', { text: 'Templates' }), h('button', { class: 'link', onclick: () => Nav.tab('templates') }, 'See all')),
      bubbles,
      h('div', { style: 'height:20px' }),
    ]);
    function renderBanners() {
      banners.innerHTML = '';
      if (DB.isMemory()) banners.appendChild(UI.banner('err', 'alert', 'Storage isn\'t available — projects won\'t be saved when the app closes.'));
      if (!U.online()) banners.appendChild(UI.banner('warn', 'offline', 'You\'re offline. Editor, Photo Editor, CC/XML and installed packs still work.'));
      if (KV.get('lowRamAuto')) banners.appendChild(UI.banner('warn', 'zap', 'Low-RAM profile is ON: lighter preview for smooth editing on this phone.'));
    }
    async function renderContinue() {
      continueWrap.innerHTML = '';
      const le = KV.get('lastEditing', null);
      if (!le || !le.id) return;
      const list = await Projects.list();
      const e = list.find(x => x.id === le.id);
      if (!e) return;
      const rv = KV.get('resume:' + le.id, null);
      const t = rv && typeof rv.t === 'number' ? rv.t : 0;
      const th = h('div', { class: 'cc-thumb' }, e.thumb ? h('img', { src: e.thumb, alt: '' }) : ic('film'));
      const card = h('button', { class: 'continue-card', onclick: () => Nav.go('editor', { id: e.id }) },
        th,
        h('div', { class: 'grow', style: 'min-width:0' },
          h('div', { class: 'cc-kicker', text: 'CONTINUE EDITING' }),
          h('div', { class: 'cc-name ell', text: e.name }),
          h('div', { class: 'cc-sub ell', text: (t > 0.05 ? 'Resume at ' + U.dur(t) + ' · ' : '') + 'Draft saved · ' + Shell.ago(le.at || e.updatedAt) })),
        h('span', { class: 'cc-go', 'aria-hidden': 'true' }, ic('play', 'sm')));
      continueWrap.appendChild(card);
    }
    async function renderRecent() {
      const list = (await Projects.list()).slice(0, 4);
      recent.innerHTML = '';
      if (!list.length) { recent.appendChild(UI.empty('film', 'No projects yet. Start a new video project or pick a template.', h('button', { class: 'btn primary', onclick: () => Shell.newProjectSheet() }, ic('plus'), 'New project'))); return; }
      list.forEach(e => recent.appendChild(Shell.projectCard(e, { onChange: renderRecent })));
    }
    async function renderBubbles() {
      const tr = Templates.builtIn().filter(t => ['trending', 'intro', 'beat'].includes(t.cat)).slice(0, 8);
      bubbles.innerHTML = '';
      tr.forEach(t => {
        const inner = h('div', { class: 'b-in' }, ic('layout'));
        bubbles.appendChild(h('button', { class: 'bubble', 'aria-label': 'Template ' + t.name, onclick: () => Nav.go('tpl', { id: t.id }) }, h('div', { class: 'b-ring' }, inner), h('span', { text: t.name })));
        Templates.thumb(t.id).then(u => { if (u) { inner.innerHTML = ''; inner.appendChild(h('img', { src: u, alt: '' })); } }).catch(() => { });
      });
    }
    const offs = [];
    return {
      el,
      mount() {
        renderBanners(); renderContinue(); renderRecent(); renderBubbles();
        const reloadRecents = U.debounce(() => { renderContinue(); renderRecent(); }, 200);
        offs.push(Projects.on('change', reloadRecents));
        const on = () => renderBanners();
        window.addEventListener('online', on); window.addEventListener('offline', on);
        offs.push(() => { window.removeEventListener('online', on); window.removeEventListener('offline', on); });
      },
      unmount() { offs.forEach(f => f()); },
    };
  });

  /* =================================================================
     COMMUNITY REPORTS — report content / copyright + admin local queue
     ================================================================= */
  function openReportFlow(prefill) {
    const item = h('input', { class: 'input', placeholder: 'Item title / creator / link', maxlength: 120, 'aria-label': 'Reported item' }); if (prefill) item.value = prefill;
    const reasonSel = h('select', { class: 'input', 'aria-label': 'Reason' }, ['Copyright violation', 'Stolen / reposted content', 'Adult / unsafe content', 'Hate or harassment', 'Spam / scam / malware', 'Other'].map(r => h('option', { value: r, text: r })));
    const details = h('textarea', { class: 'input', rows: 3, maxlength: 600, placeholder: 'Describe the issue, include proof/links if possible…', 'aria-label': 'Report details' });
    const err = h('div', { class: 'err-text hidden' });
    const btn = h('button', { class: 'btn primary block' }, ic('send', 'sm'), 'Submit report');
    const sh = UI.sheet({ title: 'Report content / copyright', body: h('div', { class: 'col', style: 'gap:12px' }, h('div', { class: 't-cap muted', text: 'Reports are saved for admin review. For urgent copyright/DMCA requests, also send details on Discord or GitHub. Never share passwords or private info.' }), UI.field('Which item?', item), UI.field('Reason', reasonSel), UI.field('Details', details), err), footer: btn });
    btn.onclick = async () => {
      err.classList.add('hidden');
      if (item.value.trim().length < 2) { err.textContent = 'Tell us which item you are reporting.'; err.classList.remove('hidden'); item.focus(); return; }
      if (details.value.trim().length < 5) { err.textContent = 'Add a few details so admin can verify the report.'; err.classList.remove('hidden'); details.focus(); return; }
      const rec = { id: U.uid('rep'), item: item.value.trim().slice(0, 120), reason: reasonSel.value, details: details.value.trim().slice(0, 600), at: Date.now(), status: 'open' };
      const arr = KV.get('reportQueue', []) || []; arr.unshift(rec); KV.set('reportQueue', arr.slice(0, 100));
      Diag.add('report', 'Content report submitted', rec.reason + ' · ' + rec.item);
      sh.close();
      const open = await UI.dialog({ title: 'Report submitted', text: 'Thanks — the report is queued for admin review. For copyright removal, also post the item link and proof on our Discord so it can be handled faster.', icon: 'ok', actions: [{ label: 'Close', kind: 'secondary', value: false }, { label: 'Open Discord', kind: 'primary', value: true }], cancelValue: false });
      if (open) U.openLink(CONFIG.LINKS.discord);
    };
  }
  Nav.register('reports', () => {
    const body = h('div', { class: 'scroll' });
    const el = h('div', null, UI.topbar('Report Queue (Admin)'), body);
    const render = () => {
      body.innerHTML = '';
      const arr = KV.get('reportQueue', []) || [];
      if (!Community.isAdmin()) { body.appendChild(UI.empty('shield', 'Admin sign in needed. Reports submitted on this device are still saved and can be reviewed after admin login.')); return; }
      if (!arr.length) { body.appendChild(UI.empty('ok', 'No reports. Community looks clean!')); return; }
      const list = h('div', { class: 'card list', style: 'margin:10px 16px' });
      arr.forEach(r => list.appendChild(h('div', { class: 'li', style: 'align-items:flex-start' }, h('div', { class: 'li-ic' }, ic('alert', 'sm')), h('div', { class: 'grow' }, h('div', { class: 'li-t', text: r.item }), h('div', { class: 'li-s', text: r.reason + ' · ' + new Date(r.at).toLocaleString() }), h('div', { class: 't-cap muted', style: 'margin-top:4px', text: r.details })), h('button', { class: 'btn ghost sm', onclick: () => { KV.set('reportQueue', arr.filter(x => x.id !== r.id)); render(); } }, 'Resolve'))));
      body.appendChild(list);
    };
    return { el, mount: render };
  });

  async function freezeFrameLayer() {
    const l = Ed.layer();
    if (!l || !M.isVisual(l)) { UI.toast('Select a video or photo layer first.', { type: 'warn' }); return; }
    const p = Ed.p, t = Player.time();
    const bz = Shell.busy('Creating freeze frame…', { progress: true });
    try {
      const blob = await Exporter.framePng(p, t);
      const meta = await Media.importFile(new File([blob], 'freeze-frame.png', { type: 'image/png' }), { kind: 'image' });
      const nl = M.newLayer(p, 'image', { media: meta.hash, start: t, dur: 1.2, name: 'Freeze frame' });
      nl.fit = 'fill';
      bz.close();
      Ed.addLayer(nl);
      UI.toast('Freeze frame added at playhead (1.2s)', { type: 'ok' });
    } catch (e) { bz.close(); UI.alert('Freeze frame failed', (e && e.message) || 'Could not create freeze frame.', 'alert', 'err'); }
  }

  /* =================================================================
     COMPACT EDITOR TOOLBAR — daily tools up front, the rest in "More"
     ================================================================= */
  (function installCompactToolbar() {
    const E = Ed, P = Ed.P; if (!E || !P) return;
    const TB = (icon, label, fn, o = {}) => h('button', { class: 'tbtn' + (o.cls ? ' ' + o.cls : '') + (o.on ? ' on' : ''), disabled: o.disabled, 'aria-label': label, onclick: (e) => fn(e.currentTarget) }, ic(icon), h('span', { text: label }));
    function openOrderSheet(l) {
      const p = E.p, arr = p.layers, isMain = p.main.includes(l);
      if (isMain) { UI.toast('Main track clips reorder by dragging on the timeline.', { ms: 2200 }); return; }
      const mv = (fn) => { E.edit(() => { const i = arr.indexOf(l); if (i < 0) return; arr.splice(i, 1); arr.splice(U.clamp(fn(i), 0, arr.length), 0, l); }, { structure: true }); };
      const sh = UI.sheet({ title: 'Layer order', body: h('div', { class: 'card list' }) });
      const item = (icon, label, fn) => h('button', { class: 'li', style: 'width:100%;text-align:left', onclick: () => { sh.close(); mv(fn); } }, h('div', { class: 'li-ic' }, ic(icon, 'sm')), h('div', { class: 'grow' }, h('div', { class: 'li-t', text: label })), ic('chevr', 'sm'));
      sh.body.append(item('up', 'Bring to front', () => arr.length), item('chevu', 'Move forward', i => i + 1), item('chevd', 'Move backward', i => i - 1), item('down', 'Send to back', () => 0));
    }
    E.openMoreTools = function () {
      const l = E.layer(), t = l && l.type, main = l && E.isMain(l), pro = E.isPro(), lk = l && l.locked;
      const body = h('div', { class: 'col', style: 'gap:2px' });
      const sh = UI.sheet({ title: l ? 'More · ' + (l.name || M.TYPE_NAMES[t] || 'Layer') : 'More tools', body });
      const section = (title, items) => {
        const arr = items.filter(Boolean); if (!arr.length) return;
        body.appendChild(h('div', { class: 'more-sheet-h', text: title }));
        const grid = h('div', { class: 'more-sheet-grid' });
        arr.forEach(([icon, label, fn, o = {}]) => grid.appendChild(h('button', {
          class: 'more-sheet-btn' + (o.on ? ' on' : '') + (o.danger ? ' danger' : ''), disabled: o.disabled,
          onclick: () => { if (o.disabled) return; sh.close(); setTimeout(() => { try { fn(); } catch (e) { console.warn(e); UI.toast(e.message || 'Tool failed', { type: 'err' }); } }, 100); },
        }, ic(icon, 'sm'), h('span', { text: label }))));
        body.appendChild(grid);
      };
      if (!l || !M.isVisual(l)) {
        if (t === 'audio') {
          section('Audio', [
            ['beat', 'Beats', () => P.beats(l.id)], ['replace', 'Replace', () => E.replaceMedia()],
            ['dup', 'Duplicate', () => E.duplicateSel()], ['scissors', 'Split', () => E.splitSel()],
            [l.muted ? 'volume' : 'mute', l.muted ? 'Unmute' : 'Mute', () => E.toggle('muted')],
            ['trash', 'Delete', () => E.deleteSel(), { danger: true }],
          ]);
        } else {
          section('Add & canvas', [
            ['music', 'Audio', () => E.audioSheet()], ['beat', 'Beats', () => P.beats()], ['flag', 'Markers', () => P.markers()],
            ['phone', 'Safe zone', () => P.safeZone(), { on: E.p && E.p.safeZone !== 'none' }],
            ['grid', 'Grid', () => { E.grid = !E.grid; E.updateOverlays(); E.renderToolbar(); }, { on: E.grid }],
            ['ratio', 'Canvas', () => P.canvas()],
          ]);
          section('Studio', [
            !LITE ? ['layers', 'XML / CC', () => ccSheet()] : null, ['image', 'Cover', () => openCoverPicker()],
            ['sparkles', 'Quick Style', () => Nav.go('quickstyle')], ['scissors', 'Smart Cut', () => Nav.go('scenecut')],
            ['wand', 'Remove BG', () => Nav.go('bgremove')], ['text', 'Remove text', () => Nav.go('removetext')],
            ['bulb', 'Idea Finder', () => Nav.go('idea')],
            ['brush', 'Photo Editor', () => Nav.go('photo')], ['music', 'Sounds', () => E.sfxSheet()],
          ]);
          section('Layers', [
            pro ? ['shapes', 'Shape', () => E.addShape()] : null, pro ? ['square', 'Solid', () => E.addSolid()] : null,
            pro ? ['slot', 'Slot', () => E.addSlot()] : null,
          ]);
        }
        return;
      }
      const dis = { disabled: lk };
      section('Layer', [
        ['move', 'Move', () => P.transform(), dis], !LITE ? ['layers', 'Object', () => openObjectPanel(), {}] : null,
        ['image', 'Freeze frame', () => freezeFrameLayer(), dis],
        ['scissors', 'Split', () => E.splitSel(), dis], ['dup', 'Duplicate', () => E.duplicateSel(), dis],
        (t === 'video' || t === 'image' || t === 'audio') ? ['replace', 'Replace', () => E.replaceMedia(), dis] : null,
      ]);
      section('Style', [
        ['opacity', 'Opacity', () => P.opacity(), dis], ['zap', 'Enhance', () => openEnhance(), dis],
        (t === 'video' || t === 'image' || t === 'placeholder') ? ['brush', 'Change BG', () => openChangeBg(), dis] : null,
        (t === 'image' && l.media) ? ['wand', 'Remove BG', () => Nav.go('bgremove', { hash: l.media, layerId: l.id }), dis] : null,
        (t === 'image' && l.media) ? ['text', 'Remove text', () => Nav.go('removetext', { hash: l.media, layerId: l.id }), dis] : null,
        pro ? ['diamond', 'Keyframes', () => P.keyframes(), dis] : null,
        pro ? ['layers', 'Blending', () => P.blend(), dis] : null,
        pro ? ['border', 'Border', () => P.border(), dis] : null,
        (!main && pro) ? ['blend', 'In / Out', () => P.inout(), dis] : null,
        (!main && pro) ? ['up', 'Order', () => openOrderSheet(l), dis] : null,
        (t === 'text' || t === 'caption') ? ['text', 'Text anim', () => P.textAnim(), dis] : null,
        (t === 'text' || t === 'caption') ? ['layers', 'Text behind', () => textBehind(), dis] : null,
        t === 'video' ? ['link', l.muted ? 'Link audio' : 'Unlink audio', () => unlinkAudio(l), dis] : null,
      ]);
      if (E.isMotion() && M.isVisual(l)) section('Motion', [['zap', 'Motion Lab', () => P.motionLab(), dis]]);
      section('More actions', [
        t === 'video' || t === 'audio' ? [l.muted ? 'volume' : 'mute', l.muted ? 'Unmute' : 'Mute', () => E.toggle('muted'), dis] : null,
        pro ? [l.hidden ? 'eyeoff' : 'eye', l.hidden ? 'Show' : 'Hide', () => E.toggle('hidden')] : null,
        pro ? [l.locked ? 'unlock' : 'lock', l.locked ? 'Unlock' : 'Lock', () => E.toggle('locked')] : null,
        ['trash', 'Delete', () => E.deleteSel(), { danger: true, disabled: lk }],
      ]);
    };
    E.renderToolbar = function () {
      const bar = E.tbar; if (!bar) return;
      if (E.el) E.el.classList.toggle('has-sel', !!E.layer());
      bar.innerHTML = '';
      const l = E.layer(), pro = E.isPro();
      const add = (icon, label, fn, o) => TB(icon, label, fn, o || {});
      const moreBtn = TB('moreh', 'More', () => E.openMoreTools(), { cls: 'more' });
      if (!l) {
        U.append(bar, [
          add('plus', 'Add', () => E.addSheet()), add('video', 'Media', () => E.addMedia(true)),
          add('layers', 'Overlay', () => E.addMedia(false)), add('text', 'Text', () => E.addText()),
          add('ratio', 'Canvas', () => P.canvas()), moreBtn,
        ]);
        return;
      }
      const t = l.type, main = E.isMain(l), lk = !!l.locked, dis = { disabled: lk };
      const items = [add('check', 'Done', () => E.select(null))];
      if (t === 'placeholder') items.push(add('upload', 'Fill slot', () => E.fillPlaceholder(), dis));
      if (t === 'text' || t === 'caption') {
        items.push(add('edit', 'Edit', () => P.textEdit(), dis), add('text', 'Font', () => P.font(), dis), add('palette', 'Style', () => P.textStyle(), dis));
        if (t === 'caption') items.push(add('captions', 'Caption', () => P.captionStyle(), dis));
        items.push(add('sparkles', 'Animation', () => openAnimations(), dis), !LITE ? add('layers', 'Object', () => openObjectPanel(), {}) : null, moreBtn);
      } else if (t === 'shape') {
        items.push(add('shapes', 'Shape', () => P.shape(), dis), add('effects', 'Effects', () => P.effects(), dis), add('sparkles', 'Animation', () => openAnimations(), dis), add('move', 'Move', () => P.transform(), dis), add('layers', 'Object', () => openObjectPanel(), {}), moreBtn);
      } else if (t === 'solid') {
        items.push(add('bucket', 'Colour', () => P.solidColor(), dis), add('effects', 'Effects', () => P.effects(), dis), add('sparkles', 'Animation', () => openAnimations(), dis), add('move', 'Move', () => P.transform(), dis), add('layers', 'Object', () => openObjectPanel(), {}), moreBtn);
      } else if (t === 'audio') {
        items.push(add('speed', 'Speed', () => P.speed(), dis), add('volume', 'Volume', () => P.volume(), dis), add('brush', 'Clean up', () => openAudioCleanup(), dis), add('beat', 'Beats', () => P.beats(l.id), dis), moreBtn);
      } else {
        // video / image / placeholder — Lite keeps basic tools; Motion adds Mask & Object
        items.push(add('effects', 'Effects', () => P.effects(), dis), add('palette', 'Filters', () => P.filters(), dis), add('sliders', 'Adjust', () => P.adjust(), dis), add('fit', 'Crop', () => P.crop(), dis));
        if (!LITE) items.push(add('layers', 'Mask', () => openMask(), dis));
        items.push(add('sparkles', 'Animation', () => openAnimations(), dis));
        if (!LITE) items.push(add('copy', 'Object', () => openObjectPanel(), {}));
        items.push(moreBtn);
      }
      U.append(bar, items);
    };
  })();

  /* =================================================================
     SHARE-TO-EDIT (Android bridge calls V3.onSharedFile(json))
     ================================================================= */
  async function onSharedFile(json) {
    try {
      // wait until boot has initialised navigation (the bridge may fire onPageFinished slightly early)
      for (let i = 0; i < 60; i++) { if (Nav.current() && document.querySelector('.screen')) break; await U.sleep(150); }
      const o = typeof json === 'string' ? JSON.parse(json) : json; if (!o || !o.data) return;
      const bin = U.b64ToBytes(o.data);
      const file = new File([bin], o.name || 'shared-file', { type: o.mime || '' });
      const meta = await Media.importFile(file);
      if (meta.kind === 'image') { Nav.go('photo', { hash: meta.hash, name: meta.name }); UI.toast('Photo opened in Photo Editor', { type: 'ok' }); return; }
      const p = M.newProject(meta.kind === 'video' ? { ratio: (meta.w || 720) >= (meta.h || 1280) ? '16:9' : '9:16' } : {});
      p.name = (meta.name || 'Shared clip').replace(/\.[^.]+$/, '').slice(0, 34);
      if (meta.kind === 'video') { if (meta.w && meta.h) { p.width = meta.w; p.height = meta.h; } p.fps = Cat.FPS.includes(Math.round(meta.fps || 30)) ? Math.round(meta.fps || 30) : 30; const l = M.newLayer(p, 'video', { media: meta.hash, srcDur: meta.dur, start: 0, name: p.name }); p.main.push(l); }
      else { const l = M.newLayer(p, 'audio', { media: meta.hash, srcDur: meta.dur, start: 0, name: p.name }); p.layers.push(l); }
      M.layoutMain(p); await Projects.save(p, { touch: true }); Session.p = null;
      Nav.go('editor', { id: p.id }); UI.toast('Shared file opened in editor', { type: 'ok' });
    } catch (e) { UI.alert('Could not open shared file', e.message || 'Try importing it from the editor instead.', 'alert', 'warn'); }
  }

  function openExportQueue() { try { Nav.go('exportqueue'); } catch (e) { } }

  /* =================================================================
     BOOT HELPERS
     ================================================================= */
  function boot() {
    // Low-RAM auto profile: enable light preview automatically on weak phones (both editions)
    try {
      const tier = Settings.get('deviceTier') || U.deviceTier();
      const ram = navigator.deviceMemory || 4;
      if (Settings.get('lowRamAuto') === undefined) {
        const low = tier === 'low' || ram <= 3;
        Settings.set('lowRamAuto', low);
        if (low) { Settings.set('lowQualityPreview', true); Settings.set('smoothMode', 'off'); try { Player.setLowQuality(true); } catch (e) { } }
      }
      if (Settings.get('defaultMode') === 'motion' && LITE) Settings.set('defaultMode', 'pro');
    } catch (e) { }
    // expose helpers for export sheet & third-party hooks
    try { Ed.openCoverPicker = openCoverPicker; Ed.ccSheet = ccSheet; Ed.saveCCFromEditor = saveCCFromEditor; Ed.saveCC = saveCC; Ed.ccToXml = ccToXml; Ed.exportProjectXML = exportProjectXML; Ed.importProjectXML = async () => { const fs = await U.pickFiles('.xml,text/xml,*/*', false); if (!fs.length) return; await runImportCCFlow(); }; if (Ed.P) { Ed.P.cc = ccSheet; Ed.P.cover = openCoverPicker; } Ed.queueCurrent = queueCurrentProject; } catch (e) { }
    // Extend the export sheet with "Add to export queue" (non-destructive patch)
    try {
      const origOpen = Ed.X.open;
      Ed.X.open = async function () { await origOpen.apply(this, arguments); setTimeout(patchExportSheet, 60); };
    } catch (e) { }
  }
  function patchExportSheet() {
    const shEl = document.querySelector('.sheet');
    if (!shEl || shEl.querySelector('.v3-queue-btn')) return;
    const footer = shEl.querySelector('.sh-f'); if (!footer) return;
    const exBtn = footer.querySelector('.btn.primary'); if (!exBtn) return;
    const note = h('div', { class: 't-cap muted v3-queue-note', style: 'margin:2px 0 8px;text-align:center;line-height:16px', text: 'Export runs in the background — minimize the app or lock the screen. Keep MemiCut in recent apps; swiping it away stops the export.' });
    const qb = h('button', { class: 'btn secondary block v3-queue-btn', onclick: () => { queueCurrentProject(); const s = shEl; const closeBtn = s.querySelector('.sh-h .ibtn'); if (closeBtn) closeBtn.click(); setTimeout(() => Nav.go('exportqueue'), 120); } }, ic('list', 'sm'), 'Add to Export Queue (background)');
    footer.insertBefore(note, footer.firstChild);
    footer.appendChild(qb);
  }
  // Editor sheet patches: keep old export sheet behavior + add CC & Cover shortcuts in the add sheet
  try {
    const _origAddSheet = Ed.addSheet;
    Ed.addSheet = function () {
      _origAddSheet();
      setTimeout(() => {
        const grid = document.querySelector('.sheet .toolgrid'); if (!grid || grid.querySelector('[data-v3]')) return;
        const b = (icon, label, fn) => h('button', { dataset: { v3: '1' }, onclick: () => { const close = grid.closest('.sheet').querySelector('.sh-h .ibtn'); if (close) close.click(); setTimeout(fn, 80); } }, ic(icon), h('span', { text: label }));
        grid.append(b('layers', 'XML / CC', ccSheet), b('sparkles', 'Quick Style', () => { Nav.go('quickstyle'); }), b('image', 'Cover', openCoverPicker), b('scissors', 'Smart Cut', () => Nav.go('scenecut')), b('globe', 'Photo Editor', () => Nav.go('photo')));
      }, 30);
    };
  } catch (e) { }
  return {
    boot, listCC, saveCC, removeCC, BUILTIN_CC, ccToXml, applyCCObject, parseAmXml, parseOwnXml, importCCFile, exportCCFile, runImportCCFlow, openCCDetail, ccSheet, saveCCFromEditor,
    packOfEffect, packById, PACKS, effectAllowed, filterAllowed, promptPackForEffect, promptPackForFilter, installPack, removePack, packStorage, isInstalled,
    noteRecent, recents, favs, isFav, toggleFav, filterFxList, packHidden, makePackFiles,
    openAnimations, openMask, openChangeBg, openEnhance, openAudioCleanup, unlinkAudio, textBehind, objectPanel: openObjectPanel,
    openCoverPicker, setProjectCover, pickProjectForCover, openCollageBuilder, ExportQueue, queueCurrentProject, openExportQueue, legalDocs: LEGAL_DOCS, openReportFlow, onSharedFile,
    ANIMS_IN, ANIMS_LOOP, ANIMS_COMBO, QUICK_STYLES, applyQuickStyle, PHOTO_FILTERS, detectScenes, renderPhoto, drawPhotoBase, photoCssFilter, aiImageRequest,
  };
})();
window.V3 = V3;

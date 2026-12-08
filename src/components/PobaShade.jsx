import React, { useEffect, useRef } from 'react';

const VERTEX_SHADER = `
  attribute vec2 a_position;
  void main() {
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  precision mediump float;
  uniform vec2 u_resolution;
  uniform float u_time;
  uniform vec2 u_mouse;
  uniform vec3 u_color1;
  uniform vec3 u_color2;
  uniform vec3 u_color3;
  uniform vec3 u_color4;

  // Smooth 2D simplex-like value noise
  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  void main() {
    vec2 uv = gl_FragCoord.xy / u_resolution.xy;
    float aspect = u_resolution.x / max(1.0, u_resolution.y);
    vec2 p = vec2(uv.x * aspect, uv.y);

    // Cursor-reactive swirl
    vec2 m = vec2(u_mouse.x * aspect, u_mouse.y);
    vec2 d = p - m;
    float dist = length(d);
    float swirl = exp(-dist * 3.2) * 1.35;
    float s = sin(swirl);
    float c = cos(swirl);
    p = m + mat2(c, -s, s, c) * d;

    // Layered waves
    float t = u_time * 0.35;
    float n = noise(p * 2.2 + vec2(t * 0.4, -t * 0.25));
    float wave1 = sin(p.x * 3.2 + p.y * 2.1 + t + n * 2.4);
    float wave2 = cos(p.x * 2.0 - p.y * 2.8 - t * 0.8 + n * 1.8);
    float mixVal = clamp(0.5 + 0.28 * wave1 + 0.22 * wave2, 0.0, 1.0);

    // Soften red so it stays airy and keeps dark hero text crisp
    float redAmount = smoothstep(0.62, 0.98, mixVal) * 0.22;

    vec3 base = mix(u_color2, mix(u_color3, u_color4, uv.y), uv.x);
    vec3 col = mix(base, u_color1, redAmount);

    gl_FragColor = vec4(col, 1.0);
  }
`;

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return [
    ((num >> 16) & 255) / 255,
    ((num >> 8) & 255) / 255,
    (num & 255) / 255,
  ];
}

export function PobaShade({
  colors = ['#FF0000', '#FFFFFF', '#FFFFFF', '#FFFFFF'],
  className = '',
  style = {},
}) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl', { alpha: false, antialias: true });
    if (!gl) return;

    const compile = (type, src) => {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, src);
      gl.compileShader(shader);
      return shader;
    };

    const vs = compile(gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compile(gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    const program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const posLoc = gl.getAttribLocation(program, 'a_position');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(program, 'u_resolution');
    const uTime = gl.getUniformLocation(program, 'u_time');
    const uMouse = gl.getUniformLocation(program, 'u_mouse');
    const uC1 = gl.getUniformLocation(program, 'u_color1');
    const uC2 = gl.getUniformLocation(program, 'u_color2');
    const uC3 = gl.getUniformLocation(program, 'u_color3');
    const uC4 = gl.getUniformLocation(program, 'u_color4');

    gl.uniform3fv(uC1, hexToRgb(colors[0] || '#FF0000'));
    gl.uniform3fv(uC2, hexToRgb(colors[1] || '#FFFFFF'));
    gl.uniform3fv(uC3, hexToRgb(colors[2] || '#FFFFFF'));
    gl.uniform3fv(uC4, hexToRgb(colors[3] || '#FFFFFF'));

    let mouseX = 0.5;
    let mouseY = 0.5;
    let targetX = 0.5;
    let targetY = 0.5;

    const onMouseMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        targetX = (e.clientX - rect.left) / rect.width;
        targetY = 1.0 - (e.clientY - rect.top) / rect.height;
      }
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
        gl.viewport(0, 0, canvas.width, canvas.height);
      }
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('resize', resize);
    resize();

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frame = 0;
    const start = performance.now();

    const render = (now) => {
      resize();
      mouseX += (targetX - mouseX) * 0.08;
      mouseY += (targetY - mouseY) * 0.08;

      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, reduced ? 0 : (now - start) / 1000);
      gl.uniform2f(uMouse, mouseX, mouseY);
      gl.drawArrays(gl.TRIANGLES, 0, 6);

      if (!reduced) {
        frame = requestAnimationFrame(render);
      }
    };

    frame = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('resize', resize);
    };
  }, [colors]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={className}
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        zIndex: 0,
        pointerEvents: 'none',
        ...style,
      }}
    />
  );
}

export default PobaShade;


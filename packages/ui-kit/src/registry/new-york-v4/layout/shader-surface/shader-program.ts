import type { ShaderUniformValue } from './shader-surface.types';

const VERTEX = 'attribute vec2 a; void main(){ gl_Position = vec4(a, 0.0, 1.0); }';

/** Compile et lie un programme plein écran. Lève une erreur avec le journal du pilote. */
export function createShaderProgram(gl: WebGLRenderingContext, fragment: string): WebGLProgram {
  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(shader) ?? 'Compilation du shader impossible');
    }
    return shader;
  };
  const program = gl.createProgram()!;
  gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragment));
  gl.bindAttribLocation(program, 0, 'a');
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program) ?? 'Édition de liens du shader impossible');
  }
  gl.useProgram(program);
  // Un seul triangle couvrant l'écran.
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  return program;
}

export function setShaderUniform(gl: WebGLRenderingContext, location: WebGLUniformLocation, value: ShaderUniformValue) {
  if (typeof value === 'number') gl.uniform1f(location, value);
  else if (value instanceof Float32Array) gl.uniform3fv(location, value);
  else if (value.length === 2) gl.uniform2f(location, value[0], value[1]);
  else if (value.length === 3) gl.uniform3f(location, value[0], value[1], value[2]);
  else gl.uniform4f(location, value[0], value[1], value[2], value[3]);
}

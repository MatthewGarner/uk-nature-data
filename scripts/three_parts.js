// No longer used by the site, kept as the way back from scripts/small_engine.js.
// The parts of three.js (MIT) that the 3D paper scenes use. To rebuild site/3d/three.min.js:
//   npm i three@0.187.0 esbuild && npx esbuild scripts/three_parts.js --bundle --minify --format=esm --outfile=site/3d/three.min.js
export { WebGLRenderer, Scene, PerspectiveCamera, Color, Fog, Group, Mesh, Shape, Path, ShapeGeometry, BufferGeometry, BufferAttribute,
  InstancedBufferGeometry, InstancedBufferAttribute, PlaneGeometry, CircleGeometry, MeshLambertMaterial, MeshBasicMaterial, MeshDepthMaterial, ShaderMaterial,
  CanvasTexture, TextureLoader, DirectionalLight, HemisphereLight, Vector2, Vector3, DoubleSide, RepeatWrapping, SRGBColorSpace,
  PCFShadowMap, RGBADepthPacking, WebGLRenderTarget, DataTexture, FramebufferTexture, DepthTexture, RGBAFormat, FloatType, NearestFilter,
  CustomBlending, NoBlending, NormalBlending, OneFactor, OneMinusSrcAlphaFactor, GLSL3 } from 'three';

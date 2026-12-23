// No longer used by the site except on devices where our own engine fails (site/3d/three.full.min.js, see site/3d/spare.js).
// The parts of three.js (MIT) that the 3D paper scenes use. To rebuild site/3d/three.full.min.js:
//   npm i three@0.187.0 esbuild && npx esbuild scripts/three_parts.js --bundle --minify --format=esm --outfile=site/3d/three.full.min.js
export { WebGLRenderer, Scene, PerspectiveCamera, Color, Fog, Group, Mesh, Shape, Path, ShapeGeometry, BufferGeometry, BufferAttribute,
  InstancedBufferGeometry, InstancedBufferAttribute, PlaneGeometry, CircleGeometry, MeshLambertMaterial, MeshBasicMaterial, MeshDepthMaterial, ShaderMaterial,
  CanvasTexture, TextureLoader, DirectionalLight, HemisphereLight, Vector2, Vector3, DoubleSide, RepeatWrapping, SRGBColorSpace,
  PCFShadowMap, RGBADepthPacking, WebGLRenderTarget, DataTexture, FramebufferTexture, DepthTexture, RGBAFormat, FloatType, NearestFilter,
  CustomBlending, NoBlending, NormalBlending, OneFactor, OneMinusSrcAlphaFactor, GLSL3 } from 'three';

import { UNIFORMS_WGSL, LIGHT_COUNT } from '../uniforms.js';

export default /* wgsl */ `
${UNIFORMS_WGSL}

@fragment
fn main(
  @location(0) viewPosition : vec3f,
  @location(1) viewNormal : vec3f,
) -> @location(0) vec4f {
  let normal = normalize(viewNormal);
  let albedo = uniforms.baseColor.rgb;
  let mat = uniforms.material;

  let cameraDir = normalize(-viewPosition);

  var color = vec3f(0.0);
  for (var i = 0u; i < ${LIGHT_COUNT}u; i = i + 1u) {
    let light = uniforms.lights[i];

    let lightPosition = (uniforms.view * light.position).xyz;
    let lightDir = normalize(lightPosition - viewPosition);

    let nDotL = max(0.0, dot(lightDir, normal));

    let halfVector = normalize(lightDir + cameraDir);
    let specularFactor = pow(max(0.0, dot(halfVector, normal)), mat.w);

    let ambient = mat.x * light.ambient.a * light.ambient.rgb * albedo;
    let diffuse = mat.y * nDotL * light.diffuse.a * light.diffuse.rgb * albedo;
    let specular = select(
      vec3f(0.0),
      mat.z * specularFactor * light.specular.a * light.specular.rgb,
      nDotL > 0.0
    );

    color = color + ambient + diffuse + specular;
  }

  return vec4f(color, 1.0);
}
`;
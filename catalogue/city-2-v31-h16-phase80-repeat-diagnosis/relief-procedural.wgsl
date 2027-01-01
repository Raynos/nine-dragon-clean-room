// Three.js r187 - Node System

// global
diagnostic( off, derivative_uniformity );


// directives


// structs

struct OutputStruct {
	@location( 0 ) color: vec4<f32>
};
var<private> output : OutputStruct;

// uniforms
@binding( 0 ) @group( 1 ) var nodeUniform1_sampler : sampler;
@binding( 1 ) @group( 1 ) var nodeUniform1 : texture_2d<f32>;

struct renderStruct {
	cameraPosition : vec3<f32>,
	cameraViewMatrix : mat4x4<f32>,
	cameraProjectionMatrix : mat4x4<f32>
};
@binding( 0 ) @group( 0 )
var<uniform> render : renderStruct;

struct objectStruct {
	nodeUniform2 : f32,
	nodeUniform3 : f32,
	nodeUniform4 : f32,
	nodeUniform6 : mat3x3<f32>,
	nodeUniform8 : mat4x4<f32>
};
@binding( 2 ) @group( 1 )
var<uniform> object : objectStruct;

// vars
var<private> DiffuseColor : vec4<f32>;
var<private> nodeVar0 : vec4<f32>;
var<private> nodeVar1 : vec4<f32>;
var<private> nodeVar2 : vec4<f32>;
var<private> nodeVar3 : vec4<f32>;
var<private> Metalness : f32;
var<private> Roughness : f32;
var<private> normalViewGeometry : vec3<f32>;
var<private> SpecularColor : vec3<f32>;
var<private> SpecularColorBlended : vec3<f32>;
var<private> SpecularF90 : f32;
var<private> DiffuseContribution : vec3<f32>;
var<private> EmissiveColor : vec3<f32>;
var<private> Output : vec4<f32>;

// codes
fn fn5 ( seed : u32 ) -> f32 {

	

	let nodeConst0 = ( ( seed * 747796405u ) + 2891336453u );
	let nodeConst1 = ( ( ( nodeConst0 >> ( ( nodeConst0 >> 28u ) + 4u ) ) ^ nodeConst0 ) * 277803737u );

	return ( f32( ( ( nodeConst1 >> 22u ) ^ nodeConst1 ) ) * 2.3283064365386963e-10 );

}




@fragment
fn main( @location( 0 ) v_normalViewGeometry : vec3<f32>,
	@location( 1 ) nodeVarying5 : vec4<f32>,
	@location( 2 ) nodeVarying6 : f32,
	@location( 3 ) nodeVarying7 : vec3<f32>,
	@location( 4 ) nodeVarying8 : vec3<f32> ) -> OutputStruct {

	// flow
	// code

	nodeVar0 = ( nodeVarying5 * vec4<f32>( 255.0 ) );
	let nodeConst0 = floor( ( nodeVar0.y + 0.5 ) );
	let nodeConst1 = ( ( ( ( vec3<f32>( 0.0, 0.0, 0.0 ) + ( vec3<f32>( 0.85, 0.85, 0.85 ) * vec3<f32>( f32( ( nodeConst0 == 0.0 ) ) ) ) ) + ( vec3<f32>( 0.46654671280276816, 0.4433679354094578, 0.3933748558246828 ) * vec3<f32>( f32( ( nodeConst0 == 1.0 ) ) ) ) ) + ( vec3<f32>( 0.45488350634371394, 0.4042260668973472, 0.2883506343713956 ) * vec3<f32>( f32( ( nodeConst0 == 2.0 ) ) ) ) ) + ( vec3<f32>( 0.3413333333333333, 0.1957831603229527, 0.09302883506343715 ) * vec3<f32>( f32( ( nodeConst0 == 3.0 ) ) ) ) );
	let nodeConst2 = floor( ( nodeVar0.w + 0.5 ) );
	let nodeConst3 = normalize( nodeVarying8 );
	let nodeConst4 = ( ( nodeVarying7.xz - ( nodeConst3.xz * vec2<f32>( 0.7 ) ) ) / vec2<f32>( 26.0 ) );
	let nodeConst5 = floor( ( nodeConst4 + ( cos( ( nodeConst4 * vec2<f32>( 2.3 ) ) ) * vec2<f32>( 0.16 ) ) ) );
	let nodeConst6 = ( nodeVarying7 - render.cameraPosition );
	let nodeConst7 = clamp( ( ( length( nodeConst6 ) * 0.0016257752952195381 ) / max( abs( dot( normalize( nodeConst6 ), nodeConst3 ) ), 0.15 ) ), 0.02, 8.0 );
	let nodeConst8 = mix( nodeVarying7.x, nodeVarying7.z, f32( ( abs( nodeConst3.x ) > abs( nodeConst3.z ) ) ) );
	let nodeConst9 = vec2<f32>( ( ( nodeConst8 * 0.81 ) - ( nodeVarying7.y * 0.59 ) ), ( ( nodeConst8 * 0.59 ) + ( nodeVarying7.y * 0.81 ) ) );
	let nodeConst10 = ( nodeConst9 * vec2<f32>( 0.021 ) );
	nodeVar1 = textureSampleLevel( nodeUniform1, nodeUniform1_sampler, nodeConst10, clamp( log2( max( ( nodeConst7 * 5.376 ), 1.0 ) ), 0.0, 8.0 ) );
	let nodeConst11 = ( ( nodeConst9 * vec2<f32>( 0.13 ) ) + vec2<f32>( 0.31, 0.17 ) );
	nodeVar2 = textureSampleLevel( nodeUniform1, nodeUniform1_sampler, nodeConst11, clamp( log2( max( ( nodeConst7 * 33.28 ), 1.0 ) ), 0.0, 8.0 ) );
	let nodeConst12 = vec2<f32>( ( ( nodeConst8 * 0.053 ) + ( nodeVar2.y * 0.012 ) ), ( nodeVarying7.y * 0.011 ) );
	nodeVar3 = textureSampleLevel( nodeUniform1, nodeUniform1_sampler, nodeConst12, clamp( log2( max( ( nodeConst7 * 13.568 ), 1.0 ) ), 0.0, 8.0 ) );
	DiffuseColor = vec4<f32>( clamp( ( ( ( ( mix( ( nodeConst1 * vec3<f32>( ( ( fract( ( fn5( u32( ( ( ( ( floor( ( ( floor( nodeVarying6 ) + floor( ( nodeConst2 * 1.7 ) ) ) / 4.0 ) ) * 13.0 ) + ( floor( ( ( floor( ( nodeVarying7.y / 3.2 ) ) + ( nodeConst2 * 3.0 ) ) / 7.0 ) ) * 71.0 ) ) + ( nodeConst2 * 29.0 ) ) + 1700.0 ) ) ) * 19.0 ) ) * 0.35 ) + 0.62 ) ) ), ( nodeConst1 * vec3<f32>( ( ( fract( ( fn5( u32( ( ( ( ( nodeConst5.x + 400.0 ) * 131.0 ) + ( nodeConst5.y + 400.0 ) ) + 5200.0 ) ) ) * 31.0 ) ) * 0.7 ) + 0.65 ) ) ), smoothstep( 0.07, 0.17, ( nodeConst7 / 2.9 ) ) ) * mix( vec3<f32>( 1.06, 1.05, 1.03 ), vec3<f32>( 0.6, 0.6, 0.56 ), smoothstep( 0.4, 0.68, ( ( nodeVar1.x * 0.6 ) + ( nodeVar2.x * 0.4 ) ) ) ) ) * vec3<f32>( ( 1.0 - ( ( smoothstep( 0.5, 0.85, nodeVar3.z ) * smoothstep( 0.42, 0.62, mix( nodeVar1.y, nodeVar2.x, 0.45 ) ) ) * 0.42 ) ) ) ) * vec3<f32>( ( ( nodeVar2.w * 0.16 ) + 0.92 ) ) ) * vec3<f32>( ( 1.0 - ( ( 1.0 - smoothstep( 0.06, ( max( nodeConst7, 0.02 ) + 0.06 ), ( abs( ( fract( ( ( nodeVarying7.y / 3.2 ) + 0.5 ) ) - 0.5 ) ) * 3.2 ) ) ) * 0.24 ) ) ) ), vec3<f32>( 0.0 ), vec3<f32>( 0.9 ) ), 1.0 );
	DiffuseColor.w = ( DiffuseColor.w * object.nodeUniform2 );
	DiffuseColor.w = 1.0;
	Metalness = object.nodeUniform3;
	normalViewGeometry = normalize( v_normalViewGeometry );
	let nodeConst13 = max( abs( dpdx( normalViewGeometry ) ), abs( - dpdy( normalViewGeometry ) ) );
	Roughness = min( ( max( object.nodeUniform4, 0.045 ) + max( max( nodeConst13.x, nodeConst13.y ), nodeConst13.z ) ), 1.0 );
	SpecularColor = vec3<f32>( 0.04, 0.04, 0.04 );
	SpecularColorBlended = mix( vec3<f32>( 0.04, 0.04, 0.04 ), DiffuseColor.xyz, Metalness );
	SpecularF90 = 1.0;
	DiffuseContribution = ( DiffuseColor.xyz * vec3<f32>( ( 1.0 - object.nodeUniform3 ) ) );
	EmissiveColor = vec3<f32>( 0.0, 0.0, 0.0 );
	let nodeConst14 = max( vec4<f32>( ( vec3<f32>( 0.0, 0.0, 0.0 ) + EmissiveColor ), DiffuseColor.w ), vec4<f32>( 0.0 ) );
	Output = nodeConst14;

	// result

	output.color = nodeConst14;

	return output;

}

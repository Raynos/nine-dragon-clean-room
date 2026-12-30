// Three.js r187 - Node System

// directives


// structs


// uniforms

struct renderStruct {
	cameraViewMatrix : mat4x4<f32>,
	cameraPosition : vec3<f32>,
	cameraProjectionMatrix : mat4x4<f32>
};
@binding( 0 ) @group( 0 )
var<uniform> render : renderStruct;

struct objectStruct {
	nodeUniform2 : mat3x3<f32>,
	nodeUniform3 : mat4x4<f32>,
	nodeUniform7 : f32,
	nodeUniform8 : f32,
	nodeUniform9 : f32
};
@binding( 4 ) @group( 1 )
var<uniform> object : objectStruct;

// varyings

struct VaryingsStruct {
	@location( 0 ) nodeVarying3 : f32,
	@location( 1 ) v_normalWorldGeometry : vec3<f32>,
	@location( 2 ) v_normalViewGeometry : vec3<f32>,
	@location( 3 ) v_positionWorld : vec3<f32>,
	@location( 4 ) nodeVarying7 : f32,
	@location( 5 ) nodeVarying9 : f32,
	@location( 6 ) nodeVarying10 : vec4<f32>,
	@location( 7 ) nodeVarying11 : f32,
	@builtin( position ) builtinClipSpace : vec4<f32>
};
var<private> varyings : VaryingsStruct;

// vars
var<private> normalLocal : vec3<f32>;
var<private> normalViewGeometry : vec3<f32>;
var<private> modelViewMatrix : mat4x4<f32>;
var<private> v_modelViewProjection : vec4<f32>;
var<private> v_positionView : vec3<f32>;
var<private> positionLocal : vec3<f32>;
var<private> VERTEX_v_modelViewProjection : vec4<f32>;

// codes


@vertex
fn main( @location( 0 ) tone : vec4<f32>,
	@location( 1 ) normal : vec3<f32>,
	@location( 2 ) position : vec3<f32>,
	@location( 3 ) facadeReliefKind : f32,
	@location( 4 ) facadePhase : f32 ) -> VaryingsStruct {

	// flow
	// code

	let nodeConst0 = floor( ( ( tone * vec4<f32>( 255.0 ) ).x + 0.5 ) );
	let nodeConst1 = step( 127.5, nodeConst0 );
	varyings.nodeVarying3 = ( nodeConst0 - ( nodeConst1 * 128.0 ) );
	normalLocal = normal;
	let nodeConst4 = normalize( ( render.cameraViewMatrix * vec4<f32>( ( object.nodeUniform2 * normalLocal ), 0.0 ) ).xyz );
	varyings.v_normalViewGeometry = nodeConst4;
	normalViewGeometry = normalize( varyings.v_normalViewGeometry );
	varyings.v_normalWorldGeometry = normalize( ( vec4<f32>( normalViewGeometry, 0.0 ) * render.cameraViewMatrix ).xyz );
	positionLocal = position;
	varyings.v_positionWorld = ( object.nodeUniform3 * vec4<f32>( positionLocal, 1.0 ) ).xyz;
	varyings.nodeVarying9 = facadeReliefKind;
	varyings.nodeVarying10 = tone;
	varyings.nodeVarying11 = facadePhase;
	varyings.nodeVarying7 = nodeConst1;
	modelViewMatrix = ( render.cameraViewMatrix * object.nodeUniform3 );
	v_positionView = ( modelViewMatrix * vec4<f32>( positionLocal, 1.0 ) ).xyz;
	let VERTEX_nodeConst309 = ( render.cameraProjectionMatrix * vec4<f32>( v_positionView, 1.0 ) );
	VERTEX_v_modelViewProjection = VERTEX_nodeConst309;

	// result

	varyings.builtinClipSpace = VERTEX_v_modelViewProjection;

	return varyings;

}

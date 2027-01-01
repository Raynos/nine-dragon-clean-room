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
@binding( 0 ) @group( 1 ) var nodeUniform0_sampler : sampler;
@binding( 1 ) @group( 1 ) var nodeUniform0 : texture_2d<f32>;
@binding( 2 ) @group( 1 ) var nodeUniform6_sampler : sampler;
@binding( 3 ) @group( 1 ) var nodeUniform6 : texture_2d<f32>;

struct nodeUniform5Struct {
	value : array< vec4<f32>, 4 >
};
@binding( 1 ) @group( 0 )
var<uniform> nodeUniform5 : nodeUniform5Struct;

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

// vars
var<private> DiffuseColor : vec4<f32>;
var<private> nodeVar0 : vec3<f32>;
var<private> nodeVar1 : vec2<f32>;
var<private> normalWorldGeometry : vec3<f32>;
var<private> nodeVar2 : f32;
var<private> nodeVar3 : vec4<f32>;
var<private> nodeVar4 : vec4<f32>;
var<private> nodeVar5 : f32;
var<private> nodeVar6 : vec4<f32>;
var<private> nodeVar7 : f32;
var<private> nodeVar8 : vec4<f32>;
var<private> nodeVar9 : vec4<f32>;
var<private> nodeVar10 : vec4<f32>;
var<private> nodeVar11 : vec4<f32>;
var<private> nodeVar12 : f32;
var<private> nodeVar13 : f32;
var<private> nodeVar14 : f32;
var<private> nodeVar15 : f32;
var<private> nodeVar16 : f32;
var<private> nodeVar17 : f32;
var<private> nodeVar18 : f32;
var<private> nodeVar19 : f32;
var<private> nodeVar20 : f32;
var<private> nodeVar21 : f32;
var<private> nodeVar22 : f32;
var<private> nodeVar23 : f32;
var<private> nodeVar24 : f32;
var<private> nodeVar25 : vec3<f32>;
var<private> nodeVar26 : vec3<f32>;
var<private> nodeVar27 : f32;
var<private> nodeVar28 : f32;
var<private> nodeVar29 : vec3<f32>;
var<private> nodeVar30 : f32;
var<private> nodeVar31 : f32;
var<private> nodeVar32 : f32;
var<private> nodeVar33 : vec3<f32>;
var<private> nodeVar34 : vec3<f32>;
var<private> nodeVar35 : vec3<f32>;
var<private> nodeVar36 : vec3<f32>;
var<private> nodeVar37 : vec3<f32>;
var<private> nodeVar38 : vec3<f32>;
var<private> nodeVar39 : vec3<f32>;
var<private> nodeVar40 : f32;
var<private> nodeVar41 : vec2<f32>;
var<private> nodeVar42 : f32;
var<private> nodeVar43 : f32;
var<private> nodeVar44 : f32;
var<private> nodeVar45 : f32;
var<private> nodeVar46 : f32;
var<private> nodeVar47 : f32;
var<private> nodeVar48 : f32;
var<private> nodeVar49 : f32;
var<private> nodeVar50 : f32;
var<private> nodeVar51 : f32;
var<private> nodeVar52 : f32;
var<private> limeRepair : f32;
var<private> nodeVar53 : vec3<f32>;
var<private> nodeVar54 : vec3<f32>;
var<private> nodeVar55 : vec3<f32>;
var<private> nodeVar56 : f32;
var<private> nodeVar57 : f32;
var<private> nodeVar58 : vec3<f32>;
var<private> nodeVar59 : vec4<f32>;
var<private> nodeVar60 : vec3<f32>;
var<private> nodeVar61 : f32;
var<private> nodeVar62 : f32;
var<private> nodeVar63 : f32;
var<private> sillRun : f32;
var<private> sillShadow : f32;
var<private> leakingJoint : f32;
var<private> nodeVar64 : f32;
var<private> nodeVar65 : f32;
var<private> nodeVar66 : vec3<f32>;
var<private> nodeVar67 : vec3<f32>;
var<private> nodeVar68 : vec3<f32>;
var<private> nodeVar69 : vec3<f32>;
var<private> nodeVar70 : vec3<f32>;
var<private> nodeVar71 : vec3<f32>;
var<private> nodeVar72 : vec3<f32>;
var<private> nodeVar73 : vec2<f32>;
var<private> nodeVar74 : f32;
var<private> nodeVar75 : f32;
var<private> nodeVar76 : f32;
var<private> nodeVar77 : f32;
var<private> nodeVar78 : f32;
var<private> nodeVar79 : vec3<f32>;
var<private> nodeVar80 : vec3<f32>;
var<private> nodeVar81 : vec3<f32>;
var<private> nodeVar82 : vec3<f32>;
var<private> nodeVar83 : vec3<f32>;
var<private> nodeVar84 : vec3<f32>;
var<private> nodeVar85 : vec3<f32>;
var<private> nodeVar86 : vec2<f32>;
var<private> nodeVar87 : f32;
var<private> nodeVar88 : f32;
var<private> nodeVar89 : f32;
var<private> nodeVar90 : vec3<f32>;
var<private> nodeVar91 : vec3<f32>;
var<private> nodeVar92 : vec3<f32>;
var<private> nodeVar93 : f32;
var<private> nodeVar94 : f32;
var<private> nodeVar95 : vec3<f32>;
var<private> nodeVar96 : f32;
var<private> nodeVar97 : vec3<f32>;
var<private> nodeVar98 : vec3<f32>;
var<private> nodeVar99 : vec3<f32>;
var<private> nodeVar100 : vec3<f32>;
var<private> nodeVar101 : f32;
var<private> nodeVar102 : f32;
var<private> nodeVar103 : vec2<f32>;
var<private> nodeVar104 : vec2<f32>;
var<private> nodeVar105 : f32;
var<private> nodeVar106 : f32;
var<private> nodeVar107 : vec3<f32>;
var<private> nodeVar108 : vec3<f32>;
var<private> nodeVar109 : vec3<f32>;
var<private> nodeVar110 : vec3<f32>;
var<private> nodeVar111 : vec3<f32>;
var<private> nodeVar112 : vec3<f32>;
var<private> nodeVar113 : vec3<f32>;
var<private> nodeVar114 : vec3<f32>;
var<private> nodeVar115 : f32;
var<private> nodeVar116 : vec3<f32>;
var<private> nodeVar117 : vec3<f32>;
var<private> nodeVar118 : vec3<f32>;
var<private> nodeVar119 : vec4<f32>;
var<private> nodeVar120 : f32;
var<private> nodeVar121 : f32;
var<private> nodeVar122 : vec3<f32>;
var<private> nodeVar123 : vec3<f32>;
var<private> nodeVar124 : vec3<f32>;
var<private> nodeVar125 : vec2<f32>;
var<private> nodeVar126 : f32;
var<private> nodeVar127 : vec2<f32>;
var<private> nodeVar128 : f32;
var<private> nodeVar129 : f32;
var<private> nodeVar130 : f32;
var<private> nodeVar131 : f32;
var<private> nodeVar132 : f32;
var<private> nodeVar133 : vec4<f32>;
var<private> nodeVar134 : f32;
var<private> nodeVar135 : f32;
var<private> nodeVar136 : f32;
var<private> nodeVar137 : f32;
var<private> nodeVar138 : f32;
var<private> nodeVar139 : f32;
var<private> nodeVar140 : f32;
var<private> nodeVar141 : f32;
var<private> nodeVar142 : f32;
var<private> nodeVar143 : f32;
var<private> nodeVar144 : f32;
var<private> nodeVar145 : f32;
var<private> nodeVar146 : f32;
var<private> nodeVar147 : f32;
var<private> nodeVar148 : vec3<f32>;
var<private> nodeVar149 : f32;
var<private> nodeVar150 : f32;
var<private> nodeVar151 : vec3<f32>;
var<private> nodeVar152 : vec3<f32>;
var<private> nodeVar153 : vec3<f32>;
var<private> nodeVar154 : vec3<f32>;
var<private> nodeVar155 : f32;
var<private> nodeVar156 : vec3<f32>;
var<private> nodeVar157 : vec3<f32>;
var<private> nodeVar158 : vec3<f32>;
var<private> nodeVar159 : f32;
var<private> nodeVar160 : f32;
var<private> nodeVar161 : vec3<f32>;
var<private> nodeVar162 : vec3<f32>;
var<private> nodeVar163 : vec3<f32>;
var<private> nodeVar164 : vec3<f32>;
var<private> nodeVar165 : vec3<f32>;
var<private> nodeVar166 : vec2<f32>;
var<private> nodeVar167 : f32;
var<private> nodeVar168 : f32;
var<private> nodeVar169 : f32;
var<private> nodeVar170 : f32;
var<private> nodeVar171 : f32;
var<private> nodeVar172 : f32;
var<private> nodeVar173 : f32;
var<private> nodeVar174 : f32;
var<private> nodeVar175 : f32;
var<private> nodeVar176 : f32;
var<private> nodeVar177 : f32;
var<private> nodeVar178 : f32;
var<private> nodeVar179 : f32;
var<private> nodeVar180 : f32;
var<private> nodeVar181 : f32;
var<private> nodeVar182 : f32;
var<private> nodeVar183 : f32;
var<private> nodeVar184 : f32;
var<private> nodeVar185 : f32;
var<private> nodeVar186 : f32;
var<private> nodeVar187 : f32;
var<private> nodeVar188 : f32;
var<private> nodeVar189 : f32;
var<private> nodeVar190 : f32;
var<private> nodeVar191 : f32;
var<private> nodeVar192 : vec3<f32>;
var<private> nodeVar193 : vec2<f32>;
var<private> nodeVar194 : f32;
var<private> nodeVar195 : f32;
var<private> nodeVar196 : f32;
var<private> nodeVar197 : f32;
var<private> nodeVar198 : f32;
var<private> nodeVar199 : f32;
var<private> nodeVar200 : f32;
var<private> nodeVar201 : f32;
var<private> nodeVar202 : f32;
var<private> nodeVar203 : f32;
var<private> nodeVar204 : f32;
var<private> nodeVar205 : f32;
var<private> nodeVar206 : f32;
var<private> nodeVar207 : f32;
var<private> nodeVar208 : f32;
var<private> nodeVar209 : f32;
var<private> nodeVar210 : f32;
var<private> nodeVar211 : f32;
var<private> nodeVar212 : f32;
var<private> nodeVar213 : f32;
var<private> nodeVar214 : f32;
var<private> nodeVar215 : f32;
var<private> nodeVar216 : f32;
var<private> nodeVar217 : f32;
var<private> nodeVar218 : f32;
var<private> nodeVar219 : vec2<f32>;
var<private> nodeVar220 : f32;
var<private> nodeVar221 : f32;
var<private> nodeVar222 : f32;
var<private> nodeVar223 : f32;
var<private> nodeVar224 : f32;
var<private> nodeVar225 : f32;
var<private> nodeVar226 : f32;
var<private> nodeVar227 : f32;
var<private> nodeVar228 : f32;
var<private> nodeVar229 : f32;
var<private> nodeVar230 : f32;
var<private> nodeVar231 : f32;
var<private> nodeVar232 : f32;
var<private> nodeVar233 : f32;
var<private> nodeVar234 : f32;
var<private> nodeVar235 : f32;
var<private> nodeVar236 : f32;
var<private> nodeVar237 : f32;
var<private> nodeVar238 : f32;
var<private> nodeVar239 : f32;
var<private> nodeVar240 : f32;
var<private> nodeVar241 : f32;
var<private> nodeVar242 : f32;
var<private> nodeVar243 : f32;
var<private> nodeVar244 : f32;
var<private> nodeVar245 : vec3<f32>;
var<private> nodeVar246 : f32;
var<private> nodeVar247 : vec3<f32>;
var<private> nodeVar248 : vec3<f32>;
var<private> nodeVar249 : f32;
var<private> nodeVar250 : vec3<f32>;
var<private> nodeVar251 : vec2<f32>;
var<private> nodeVar252 : f32;
var<private> nodeVar253 : vec3<f32>;
var<private> nodeVar254 : f32;
var<private> nodeVar255 : f32;
var<private> nodeVar256 : vec3<f32>;
var<private> nodeVar257 : vec2<f32>;
var<private> nodeVar258 : f32;
var<private> nodeVar259 : vec3<f32>;
var<private> nodeVar260 : vec2<f32>;
var<private> nodeVar261 : f32;
var<private> nodeVar262 : f32;
var<private> nodeVar263 : vec3<f32>;
var<private> nodeVar264 : vec3<f32>;
var<private> nodeVar265 : f32;
var<private> nodeVar266 : f32;
var<private> nodeVar267 : f32;
var<private> nodeVar268 : vec3<f32>;
var<private> nodeVar269 : f32;
var<private> nodeVar270 : f32;
var<private> nodeVar271 : vec3<f32>;
var<private> nodeVar272 : vec3<f32>;
var<private> nodeVar273 : vec3<f32>;
var<private> nodeVar274 : vec2<f32>;
var<private> nodeVar275 : f32;
var<private> nodeVar276 : vec2<f32>;
var<private> nodeVar277 : f32;
var<private> nodeVar278 : f32;
var<private> nodeVar279 : f32;
var<private> nodeVar280 : f32;
var<private> nodeVar281 : f32;
var<private> nodeVar282 : f32;
var<private> nodeVar283 : f32;
var<private> nodeVar284 : f32;
var<private> nodeVar285 : f32;
var<private> nodeVar286 : f32;
var<private> nodeVar287 : f32;
var<private> nodeVar288 : f32;
var<private> nodeVar289 : f32;
var<private> nodeVar290 : f32;
var<private> nodeVar291 : f32;
var<private> nodeVar292 : f32;
var<private> nodeVar293 : f32;
var<private> nodeVar294 : f32;
var<private> nodeVar295 : f32;
var<private> nodeVar296 : vec3<f32>;
var<private> nodeVar297 : f32;
var<private> nodeVar298 : f32;
var<private> nodeVar299 : vec3<f32>;
var<private> nodeVar300 : vec3<f32>;
var<private> nodeVar301 : vec3<f32>;
var<private> nodeVar302 : vec3<f32>;
var<private> nodeVar303 : f32;
var<private> nodeVar304 : vec3<f32>;
var<private> nodeVar305 : vec3<f32>;
var<private> nodeVar306 : f32;
var<private> nodeVar307 : vec3<f32>;
var<private> nodeVar308 : vec3<f32>;
var<private> nodeVar309 : vec3<f32>;
var<private> nodeVar310 : vec3<f32>;
var<private> nodeVar311 : vec3<f32>;
var<private> nodeVar312 : vec2<f32>;
var<private> nodeVar313 : f32;
var<private> nodeVar314 : f32;
var<private> nodeVar315 : f32;
var<private> nodeVar316 : f32;
var<private> nodeVar317 : f32;
var<private> nodeVar318 : f32;
var<private> nodeVar319 : f32;
var<private> nodeVar320 : f32;
var<private> nodeVar321 : f32;
var<private> nodeVar322 : f32;
var<private> nodeVar323 : f32;
var<private> nodeVar324 : f32;
var<private> nodeVar325 : f32;
var<private> nodeVar326 : f32;
var<private> nodeVar327 : f32;
var<private> nodeVar328 : f32;
var<private> nodeVar329 : f32;
var<private> nodeVar330 : f32;
var<private> nodeVar331 : f32;
var<private> nodeVar332 : f32;
var<private> nodeVar333 : f32;
var<private> nodeVar334 : f32;
var<private> nodeVar335 : f32;
var<private> nodeVar336 : f32;
var<private> nodeVar337 : f32;
var<private> nodeVar338 : vec3<f32>;
var<private> nodeVar339 : vec2<f32>;
var<private> nodeVar340 : f32;
var<private> nodeVar341 : f32;
var<private> nodeVar342 : f32;
var<private> nodeVar343 : f32;
var<private> nodeVar344 : f32;
var<private> nodeVar345 : f32;
var<private> nodeVar346 : f32;
var<private> nodeVar347 : f32;
var<private> nodeVar348 : f32;
var<private> nodeVar349 : f32;
var<private> nodeVar350 : f32;
var<private> nodeVar351 : f32;
var<private> nodeVar352 : f32;
var<private> nodeVar353 : f32;
var<private> nodeVar354 : f32;
var<private> nodeVar355 : f32;
var<private> nodeVar356 : f32;
var<private> nodeVar357 : f32;
var<private> nodeVar358 : f32;
var<private> nodeVar359 : f32;
var<private> nodeVar360 : f32;
var<private> nodeVar361 : f32;
var<private> nodeVar362 : f32;
var<private> nodeVar363 : f32;
var<private> nodeVar364 : f32;
var<private> nodeVar365 : vec2<f32>;
var<private> nodeVar366 : f32;
var<private> nodeVar367 : f32;
var<private> nodeVar368 : f32;
var<private> nodeVar369 : f32;
var<private> nodeVar370 : f32;
var<private> nodeVar371 : f32;
var<private> nodeVar372 : f32;
var<private> nodeVar373 : f32;
var<private> nodeVar374 : f32;
var<private> nodeVar375 : f32;
var<private> nodeVar376 : f32;
var<private> nodeVar377 : f32;
var<private> nodeVar378 : f32;
var<private> nodeVar379 : f32;
var<private> nodeVar380 : f32;
var<private> nodeVar381 : f32;
var<private> nodeVar382 : f32;
var<private> nodeVar383 : f32;
var<private> nodeVar384 : f32;
var<private> nodeVar385 : f32;
var<private> nodeVar386 : f32;
var<private> nodeVar387 : f32;
var<private> nodeVar388 : f32;
var<private> nodeVar389 : f32;
var<private> nodeVar390 : f32;
var<private> nodeVar391 : vec3<f32>;
var<private> nodeVar392 : f32;
var<private> nodeVar393 : vec3<f32>;
var<private> nodeVar394 : vec3<f32>;
var<private> nodeVar395 : f32;
var<private> nodeVar396 : vec3<f32>;
var<private> nodeVar397 : vec2<f32>;
var<private> nodeVar398 : f32;
var<private> nodeVar399 : vec3<f32>;
var<private> nodeVar400 : f32;
var<private> nodeVar401 : f32;
var<private> nodeVar402 : vec3<f32>;
var<private> nodeVar403 : vec2<f32>;
var<private> nodeVar404 : f32;
var<private> nodeVar405 : vec3<f32>;
var<private> nodeVar406 : vec2<f32>;
var<private> nodeVar407 : f32;
var<private> nodeVar408 : f32;
var<private> nodeVar409 : vec3<f32>;
var<private> nodeVar410 : vec3<f32>;
var<private> nodeVar411 : f32;
var<private> nodeVar412 : f32;
var<private> nodeVar413 : f32;
var<private> nodeVar414 : vec2<f32>;
var<private> nodeVar415 : f32;
var<private> nodeVar416 : f32;
var<private> nodeVar417 : f32;
var<private> nodeVar418 : f32;
var<private> nodeVar419 : f32;
var<private> nodeVar420 : f32;
var<private> nodeVar421 : vec3<f32>;
var<private> nodeVar422 : vec3<f32>;
var<private> nodeVar423 : vec3<f32>;
var<private> nodeVar424 : vec3<f32>;
var<private> Metalness : f32;
var<private> Roughness : f32;
var<private> normalViewGeometry : vec3<f32>;
var<private> SpecularColor : vec3<f32>;
var<private> SpecularColorBlended : vec3<f32>;
var<private> SpecularF90 : f32;
var<private> DiffuseContribution : vec3<f32>;
var<private> EmissiveColor : vec3<f32>;
var<private> nodeVar425 : vec3<f32>;
var<private> nodeVar426 : vec3<f32>;
var<private> nodeVar427 : vec3<f32>;
var<private> nodeVar428 : f32;
var<private> nodeVar429 : f32;
var<private> nodeVar430 : f32;
var<private> nodeVar431 : vec3<f32>;
var<private> nodeVar432 : vec3<f32>;
var<private> nodeVar433 : vec3<f32>;
var<private> nodeVar434 : vec3<f32>;
var<private> nodeVar435 : vec3<f32>;
var<private> nodeVar436 : vec3<f32>;
var<private> nodeVar437 : f32;
var<private> nodeVar438 : f32;
var<private> nodeVar439 : f32;
var<private> nodeVar440 : vec4<f32>;
var<private> nodeVar441 : vec4<f32>;
var<private> nodeVar442 : vec2<f32>;
var<private> roomDepth : f32;
var<private> roomHit : vec3<f32>;
var<private> nodeVar443 : vec3<f32>;
var<private> nodeVar444 : vec3<f32>;
var<private> nodeVar445 : f32;
var<private> nodeVar446 : vec4<f32>;
var<private> nodeVar447 : vec4<f32>;
var<private> nodeVar448 : vec2<f32>;
var<private> nodeVar449 : f32;
var<private> nodeVar450 : vec3<f32>;
var<private> nodeVar451 : vec3<f32>;
var<private> nodeVar452 : vec3<f32>;
var<private> nodeVar453 : vec3<f32>;
var<private> nodeVar454 : vec3<f32>;
var<private> nodeVar455 : vec3<f32>;
var<private> nodeVar456 : f32;
var<private> nodeVar457 : f32;
var<private> nodeVar458 : f32;
var<private> nodeVar459 : f32;
var<private> nodeVar460 : vec3<f32>;
var<private> nodeVar461 : f32;
var<private> nodeVar462 : f32;
var<private> nodeVar463 : vec3<f32>;
var<private> nodeVar464 : vec3<f32>;
var<private> nodeVar465 : vec3<f32>;
var<private> nodeVar466 : vec2<f32>;
var<private> nodeVar467 : f32;
var<private> nodeVar468 : vec2<f32>;
var<private> nodeVar469 : f32;
var<private> nodeVar470 : f32;
var<private> nodeVar471 : f32;
var<private> nodeVar472 : f32;
var<private> nodeVar473 : f32;
var<private> nodeVar474 : f32;
var<private> nodeVar475 : f32;
var<private> nodeVar476 : f32;
var<private> nodeVar477 : f32;
var<private> nodeVar478 : f32;
var<private> nodeVar479 : f32;
var<private> nodeVar480 : f32;
var<private> nodeVar481 : f32;
var<private> nodeVar482 : f32;
var<private> nodeVar483 : f32;
var<private> nodeVar484 : f32;
var<private> nodeVar485 : f32;
var<private> nodeVar486 : f32;
var<private> nodeVar487 : f32;
var<private> nodeVar488 : vec3<f32>;
var<private> nodeVar489 : f32;
var<private> nodeVar490 : f32;
var<private> nodeVar491 : vec3<f32>;
var<private> nodeVar492 : vec3<f32>;
var<private> nodeVar493 : vec3<f32>;
var<private> nodeVar494 : vec3<f32>;
var<private> nodeVar495 : f32;
var<private> nodeVar496 : vec3<f32>;
var<private> nodeVar497 : vec3<f32>;
var<private> nodeVar498 : vec3<f32>;
var<private> nodeVar499 : vec3<f32>;
var<private> nodeVar500 : vec3<f32>;
var<private> nodeVar501 : vec3<f32>;
var<private> nodeVar502 : vec3<f32>;
var<private> nodeVar503 : vec2<f32>;
var<private> nodeVar504 : f32;
var<private> nodeVar505 : f32;
var<private> nodeVar506 : f32;
var<private> nodeVar507 : f32;
var<private> nodeVar508 : f32;
var<private> nodeVar509 : f32;
var<private> nodeVar510 : f32;
var<private> nodeVar511 : f32;
var<private> nodeVar512 : f32;
var<private> nodeVar513 : f32;
var<private> nodeVar514 : f32;
var<private> nodeVar515 : f32;
var<private> nodeVar516 : f32;
var<private> nodeVar517 : f32;
var<private> nodeVar518 : f32;
var<private> nodeVar519 : f32;
var<private> nodeVar520 : f32;
var<private> nodeVar521 : f32;
var<private> nodeVar522 : f32;
var<private> nodeVar523 : f32;
var<private> nodeVar524 : f32;
var<private> nodeVar525 : f32;
var<private> nodeVar526 : f32;
var<private> nodeVar527 : f32;
var<private> nodeVar528 : f32;
var<private> nodeVar529 : f32;
var<private> nodeVar530 : f32;
var<private> nodeVar531 : f32;
var<private> nodeVar532 : f32;
var<private> nodeVar533 : vec2<f32>;
var<private> nodeVar534 : f32;
var<private> nodeVar535 : f32;
var<private> nodeVar536 : f32;
var<private> nodeVar537 : f32;
var<private> nodeVar538 : f32;
var<private> nodeVar539 : f32;
var<private> nodeVar540 : f32;
var<private> nodeVar541 : f32;
var<private> nodeVar542 : f32;
var<private> nodeVar543 : f32;
var<private> nodeVar544 : f32;
var<private> nodeVar545 : f32;
var<private> nodeVar546 : f32;
var<private> nodeVar547 : f32;
var<private> nodeVar548 : f32;
var<private> nodeVar549 : f32;
var<private> nodeVar550 : f32;
var<private> nodeVar551 : f32;
var<private> nodeVar552 : f32;
var<private> nodeVar553 : f32;
var<private> nodeVar554 : f32;
var<private> nodeVar555 : f32;
var<private> nodeVar556 : f32;
var<private> nodeVar557 : f32;
var<private> nodeVar558 : f32;
var<private> nodeVar559 : vec2<f32>;
var<private> nodeVar560 : f32;
var<private> nodeVar561 : vec3<f32>;
var<private> nodeVar562 : f32;
var<private> nodeVar563 : vec3<f32>;
var<private> nodeVar564 : f32;
var<private> nodeVar565 : f32;
var<private> nodeVar566 : f32;
var<private> nodeVar567 : f32;
var<private> nodeVar568 : f32;
var<private> nodeVar569 : f32;
var<private> nodeVar570 : f32;
var<private> nodeVar571 : f32;
var<private> nodeVar572 : f32;
var<private> nodeVar573 : vec2<f32>;
var<private> nodeVar574 : f32;
var<private> Output : vec4<f32>;

// codes
fn fn5 ( seed : u32 ) -> f32 {

	

	let nodeConst0 = ( ( seed * 747796405u ) + 2891336453u );
	let nodeConst1 = ( ( ( nodeConst0 >> ( ( nodeConst0 >> 28u ) + 4u ) ) ^ nodeConst0 ) * 277803737u );

	return ( f32( ( ( nodeConst1 >> 22u ) ^ nodeConst1 ) ) * 2.3283064365386963e-10 );

}


fn tsl_mod_float( x : f32, y : f32 ) -> f32 { return x - y * floor( x / y ); }


@fragment
fn main( @location( 0 ) nodeVarying3 : f32,
	@location( 1 ) v_normalWorldGeometry : vec3<f32>,
	@location( 2 ) v_normalViewGeometry : vec3<f32>,
	@location( 3 ) v_positionWorld : vec3<f32>,
	@location( 4 ) nodeVarying7 : f32,
	@location( 5 ) nodeVarying9 : f32,
	@location( 6 ) nodeVarying10 : vec4<f32>,
	@location( 7 ) nodeVarying11 : f32 ) -> OutputStruct {

	// flow
	// code

	let nodeConst2 = floor( ( nodeVarying3 + 0.5 ) );
	let nodeConst3 = ( nodeConst2 - ( ( step( 47.5, nodeConst2 ) * step( nodeConst2, 63.5 ) ) * 32.0 ) );

	if ( ( nodeConst3 == 4.0 ) ) {

		normalWorldGeometry = normalize( v_normalWorldGeometry );
		let nodeConst5 = abs( normalWorldGeometry );
		let nodeConst6 = ( nodeConst5.y > 0.6 );

		if ( nodeConst6 ) {

			nodeVar1 = v_positionWorld.xz;

		} else {


			if ( ( nodeConst5.x > nodeConst5.z ) ) {

				nodeVar2 = v_positionWorld.z;

			} else {

				nodeVar2 = v_positionWorld.x;

			}

			nodeVar1 = vec2<f32>( nodeVar2, v_positionWorld.y );

		}

		let nodeConst7 = vec2<f32>( ( ( nodeVar1.x * 0.81 ) - ( nodeVar1.y * 0.59 ) ), ( ( nodeVar1.x * 0.59 ) + ( nodeVar1.y * 0.81 ) ) );
		nodeVar3 = textureSample( nodeUniform0, nodeUniform0_sampler, ( nodeConst7 * vec2<f32>( 0.021 ) ) );
		nodeVar4 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 0.13 ) ) + vec2<f32>( 0.31, 0.17 ) ) );

		if ( ( nodeConst5.x > nodeConst5.z ) ) {

			nodeVar5 = v_positionWorld.z;

		} else {

			nodeVar5 = v_positionWorld.x;

		}

		nodeVar6 = textureSample( nodeUniform0, nodeUniform0_sampler, vec2<f32>( ( ( nodeVar5 * 0.053 ) + ( nodeVar4.y * 0.012 ) ), ( v_positionWorld.y * 0.011 ) ) );

		if ( nodeConst6 ) {

			nodeVar7 = 0.0;

		} else {

			nodeVar7 = 1.0;

		}

		let nodeConst8 = ( ( smoothstep( 0.5, 0.85, nodeVar6.z ) * smoothstep( 0.42, 0.62, mix( nodeVar3.y, nodeVar4.x, 0.45 ) ) ) * nodeVar7 );
		nodeVar8 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 0.37 ) ) + vec2<f32>( 0.53, 0.29 ) ) );
		let nodeConst9 = smoothstep( 45.0, 6.0, length( ( v_positionWorld - render.cameraPosition ) ) );
		nodeVar9 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 1.9 ) ) + vec2<f32>( 0.17, 0.71 ) ) );
		let nodeConst10 = smoothstep( 18.0, 4.0, length( ( v_positionWorld - render.cameraPosition ) ) );
		let nodeConst11 = smoothstep( 0.4, 0.68, ( ( ( nodeVar3.x * 0.6 ) + ( nodeVar4.x * 0.4 ) ) + ( ( ( ( nodeVar8.y - 0.5 ) * nodeConst9 ) + ( ( nodeVar9.x - 0.5 ) * nodeConst10 ) ) * 0.2 ) ) );
		let nodeConst12 = fract( ( ( ( nodeVar3.x * 1.9 ) + ( v_positionWorld.y * 0.083 ) ) + ( nodeVar4.y * 0.25 ) ) );
		nodeVar10 = textureSample( nodeUniform0, nodeUniform0_sampler, vec2<f32>( ( ( nodeVar5 * 0.019 ) + ( nodeVar3.y * 0.06 ) ), ( v_positionWorld.y * 0.0045 ) ) );
		let nodeConst13 = mix( vec3<f32>( 0.062, 0.066, 0.03 ), vec3<f32>( 0.125, 0.115, 0.055 ), nodeVar4.x );
		let nodeConst14 = mix( ( ( ( ( ( ( mix( vec3<f32>( 0.115, 0.11, 0.1 ), vec3<f32>( 0.235, 0.215, 0.18 ), ( abs( ( fract( ( ( ( nodeVar3.x * 3.0 ) + ( v_positionWorld.y * 0.55 ) ) + ( nodeVar4.x * 0.9 ) ) ) - 0.5 ) ) * 2.0 ) ) * vec3<f32>( ( ( nodeVar4.w * 0.5 ) + 0.7 ) ) ) * vec3<f32>( ( 1.0 - ( nodeConst8 * 0.25 ) ) ) ) * vec3<f32>( ( 1.0 - ( nodeConst11 * 0.35 ) ) ) ) * vec3<f32>( ( 1.0 - ( ( smoothstep( 0.8, 0.94, nodeConst12 ) * ( 1.0 - smoothstep( 0.94, 1.0, nodeConst12 ) ) ) * 0.55 ) ) ) ) * vec3<f32>( ( 1.0 - ( smoothstep( 0.46, 0.66, nodeVar10.z ) * 0.5 ) ) ) ) * vec3<f32>( ( ( nodeVar3.y * 0.6 ) + 0.72 ) ) ), nodeConst13, ( ( ( smoothstep( 0.0, 0.12, nodeConst12 ) * ( 1.0 - smoothstep( 0.12, 0.26, nodeConst12 ) ) ) * smoothstep( 0.42, 0.56, nodeVar4.x ) ) * 0.8 ) );
		let nodeConst15 = fract( ( ( ( v_positionWorld.y * 1.25 ) + ( nodeVar4.x * 2.2 ) ) + ( nodeVar8.x * 0.5 ) ) );
		nodeVar11 = textureSample( nodeUniform0, nodeUniform0_sampler, vec2<f32>( ( ( nodeVar5 * 0.23 ) + ( nodeVar8.y * 0.06 ) ), ( v_positionWorld.y * 0.11 ) ) );
		let nodeConst16 = vec2<f32>( ( nodeVar5 / 2.7 ), ( v_positionWorld.y / 3.1 ) );
		let nodeConst17 = fract( nodeConst16 );
		let nodeConst18 = ( fract( ( nodeConst16.x / 5.0 ) ) * 5.0 );
		let nodeConst19 = floor( nodeConst18 );
		let nodeConst20 = floor( nodeConst16 );
		let nodeConst21 = floor( ( nodeConst20.y / 3.0 ) );
		let nodeConst22 = fn5( u32( ( ( floor( ( nodeConst20.x / 5.0 ) ) + 1300.0 ) + ( nodeConst21 * 53.0 ) ) ) );
		let nodeConst23 = ( step( 0.55, fract( ( nodeConst22 * 61.0 ) ) ) + 3.0 );
		let nodeConst24 = floor( ( fract( ( nodeConst22 * 13.0 ) ) * ( 6.0 - nodeConst23 ) ) );
		let nodeConst25 = ( nodeConst24 + ( nodeConst23 * 0.5 ) );
		let nodeConst26 = ( ( nodeConst19 + 0.5 ) - nodeConst25 );
		let nodeConst27 = fn5( u32( ( ( nodeConst20.x + 8000.0 ) + ( nodeConst20.y * 71.0 ) ) ) );
		let nodeConst28 = ( ( 1.35 - ( nodeConst26 * 0.25 ) ) + ( ( fract( ( nodeConst27 * 211.0 ) ) - 0.5 ) * 0.2 ) );
		nodeVar12 = ( ( nodeConst17.x * 2.7 ) - nodeConst28 );
		let nodeConst29 = fract( ( nodeConst27 * 67.0 ) );

		if ( ( nodeConst29 < 0.1 ) ) {

			nodeVar13 = 0.4;

		} else {


			if ( ( nodeConst29 < 0.4 ) ) {

				nodeVar14 = 0.33;

			} else {


				if ( ( nodeConst29 < 0.8 ) ) {

					nodeVar15 = 0.46;

				} else {

					nodeVar15 = 0.6;

				}

				nodeVar14 = nodeVar15;

			}

			nodeVar13 = nodeVar14;

		}

		nodeVar16 = nodeVar13;
		let nodeConst30 = ( ( fract( ( nodeConst22 * 41.0 ) ) - 0.5 ) * 0.7 );
		let nodeConst31 = ( ( nodeConst30 * nodeConst26 ) + 1.5 );

		if ( ( nodeConst29 < 0.1 ) ) {

			nodeVar17 = 0.925;

		} else {


			if ( ( nodeConst29 < 0.4 ) ) {

				nodeVar18 = 0.43;

			} else {


				if ( ( nodeConst29 < 0.8 ) ) {

					nodeVar19 = 0.59;

				} else {

					nodeVar19 = 0.5;

				}

				nodeVar18 = nodeVar19;

			}

			nodeVar17 = nodeVar18;

		}

		nodeVar20 = nodeVar17;
		nodeVar21 = step( nodeConst29, 0.1 );
		nodeVar22 = ( ( nodeConst17.y * 3.1 ) - mix( ( ( ( nodeConst31 + ( ( fract( ( nodeConst27 * 157.0 ) ) - 0.5 ) * 0.3 ) ) - 0.59 ) + nodeVar20 ), min( ( nodeConst31 + 0.125 ), 2.0 ), nodeVar21 ) );
		let nodeConst32 = floor( ( fract( ( nodeConst16.y / 3.0 ) ) * 3.0 ) );
		let nodeConst33 = floor( ( fract( ( nodeConst22 * 29.0 ) ) * 2.0 ) );
		let nodeConst34 = ( nodeConst21 * 9.3 );
		let nodeConst35 = step( ( ( ( smoothstep( 348.0, 358.0, nodeConst34 ) * -0.32 ) + ( smoothstep( 424.0, 434.0, nodeConst34 ) * 0.28 ) ) + 0.76 ), fn5( u32( ( ( floor( ( nodeConst20.x / 5.0 ) ) + 900.0 ) + ( nodeConst21 * 47.0 ) ) ) ) );

		if ( ( nodeConst3 == 4.0 ) ) {

			nodeVar23 = step( abs( normalWorldGeometry.y ), 0.45 );

		} else {

			nodeVar23 = 0.0;

		}

		nodeVar24 = ( ( ( ( ( ( step( nodeConst24, nodeConst19 ) * step( nodeConst19, ( ( nodeConst24 + nodeConst23 ) - 0.5 ) ) ) * step( abs( ( nodeConst32 - nodeConst33 ) ), 0.5 ) ) + ( ( step( ( nodeConst24 + 0.5 ), nodeConst19 ) * step( nodeConst19, ( ( nodeConst24 + floor( ( fract( ( nodeConst22 * 7.0 ) ) * 3.0 ) ) ) + 0.5 ) ) ) * step( abs( ( ( nodeConst32 - nodeConst33 ) - 1.0 ) ), 0.5 ) ) ) * step( 0.08, nodeConst27 ) ) * nodeConst35 ) * nodeVar23 );
		let nodeConst36 = ( max( fwidth( nodeConst16.x ), 0.004 ) * 2.7 );
		let nodeConst37 = ( max( fwidth( nodeConst16.y ), 0.004 ) * 3.1 );
		let nodeConst38 = ( ( ( 1.0 - smoothstep( ( nodeVar16 - nodeConst36 ), ( nodeVar16 + nodeConst36 ), abs( nodeVar12 ) ) ) * ( 1.0 - smoothstep( ( nodeVar20 - nodeConst37 ), ( nodeVar20 + nodeConst37 ), abs( nodeVar22 ) ) ) ) * nodeVar24 );
		let nodeConst39 = ( nodeConst18 - nodeConst25 );
		let nodeConst40 = ( ( ( ( fract( ( nodeConst16.y / 3.0 ) ) * 9.3 ) - ( nodeConst33 * 3.1 ) ) - ( ( nodeConst30 * nodeConst39 ) + 0.68 ) ) - ( ( nodeVar4.x - 0.5 ) * 0.5 ) );
		let nodeConst41 = ( ( smoothstep( ( ( nodeConst23 * 0.5 ) + 0.35 ), ( ( nodeConst23 * 0.5 ) - 0.2 ), abs( nodeConst39 ) ) * nodeConst35 ) * nodeVar23 );
		let nodeConst42 = ( - ( nodeVar22 + nodeVar20 ) );
		let nodeConst43 = max( 0.035, nodeConst37 );
		let nodeConst44 = ( nodeVar22 / nodeVar20 );
		let nodeConst45 = normalize( ( v_positionWorld - render.cameraPosition ) );
		let nodeConst46 = max( abs( dot( nodeConst45, normalWorldGeometry ) ), 0.12 );
		let nodeConst47 = ( ( 0.4 / nodeConst46 ) * 0.0 );
		let nodeConst48 = ( ( ( nodeConst45.y + ( normalWorldGeometry.y * nodeConst46 ) ) * nodeConst47 ) / nodeVar20 );
		let nodeConst49 = ( nodeConst44 + nodeConst48 );
		let nodeConst50 = max( 0.035, nodeConst36 );
		let nodeConst51 = ( nodeVar12 / nodeVar16 );
		let nodeConst52 = step( abs( normalWorldGeometry.z ), abs( normalWorldGeometry.x ) );
		let nodeConst53 = ( ( ( mix( nodeConst45.x, nodeConst45.z, nodeConst52 ) + ( mix( normalWorldGeometry.x, normalWorldGeometry.z, nodeConst52 ) * nodeConst46 ) ) * nodeConst47 ) / nodeVar16 );
		let nodeConst54 = ( nodeConst51 + nodeConst53 );
		let nodeConst55 = ( max( ( max( ( 1.0 - smoothstep( nodeConst43, ( nodeConst43 * 1.6 ), abs( ( ( nodeConst49 - 0.38 ) * nodeVar20 ) ) ) ), ( ( 1.0 - smoothstep( nodeConst50, ( nodeConst50 * 1.6 ), abs( ( nodeConst54 * nodeVar16 ) ) ) ) * step( 0.8, nodeConst29 ) ) ) * ( 0.035 / max( nodeConst50, nodeConst43 ) ) ), ( step( min( ( nodeVar16 * ( 1.0 - abs( nodeConst54 ) ) ), ( nodeVar20 * ( 1.0 - abs( nodeConst49 ) ) ) ), 0.05 ) * 0.0 ) ) * ( 1.0 - nodeVar21 ) );
		let nodeConst56 = ( fract( ( nodeConst27 * 53.0 ) ) * 3.0 );

		if ( ( nodeConst56 < 1.0 ) ) {

			nodeVar25 = vec3<f32>( 0.075, 0.125, 0.09 );

		} else {


			if ( ( nodeConst56 < 2.0 ) ) {

				nodeVar26 = vec3<f32>( 0.17, 0.07, 0.045 );

			} else {

				nodeVar26 = vec3<f32>( 0.08, 0.11, 0.135 );

			}

			nodeVar25 = nodeVar26;

		}

		let nodeConst57 = ( ( step( abs( nodeConst54 ), 0.5 ) * step( 0.3, nodeConst49 ) ) * step( nodeConst49, 0.78 ) );
		let nodeConst58 = ( ( 1.0 - ( nodeConst51 * sign( nodeConst53 ) ) ) / max( abs( nodeConst53 ), 0.0001 ) );
		let nodeConst59 = ( ( 1.0 - ( nodeConst44 * sign( nodeConst48 ) ) ) / max( abs( nodeConst48 ), 0.0001 ) );

		if ( ( nodeConst58 < nodeConst59 ) ) {

			nodeVar27 = 0.6;

		} else {


			if ( ( nodeConst48 > 0.0 ) ) {

				nodeVar28 = 0.3;

			} else {

				nodeVar28 = 1.15;

			}

			nodeVar27 = nodeVar28;

		}

		let nodeConst60 = clamp( min( nodeConst58, nodeConst59 ), 0.0, 1.0 );
		let nodeConst61 = ( step( min( nodeConst58, nodeConst59 ), 1.0 ) * step( 0.001, 0.0 ) );
		let nodeConst62 = ( mix( 1.0, ( ( nodeVar8.w * 0.34 ) + 0.8 ), nodeConst9 ) * mix( 1.0, ( ( ( nodeVar9.w * 0.3 ) + ( nodeVar9.x * 0.36 ) ) + 0.68 ), nodeConst10 ) );
		let nodeConst63 = ( ( ( nodeVar8.x - 0.5 ) * nodeConst9 ) * 0.5 );
		let nodeConst64 = ( ( ( mix( ( mix( vec3<f32>( 0.115, 0.088, 0.06 ), vec3<f32>( 0.21, 0.175, 0.125 ), nodeVar4.y ) * vec3<f32>( ( ( mix( nodeVar4.w, nodeVar8.y, nodeConst9 ) * 0.7 ) + 0.62 ) ) ), nodeConst13, smoothstep( 0.47, 0.6, ( ( ( nodeVar3.x * 0.45 ) + ( nodeVar4.x * 0.55 ) ) + ( nodeConst63 * 0.5 ) ) ) ) * vec3<f32>( ( ( nodeConst63 * 1.5 ) + 1.0 ) ) ) * vec3<f32>( ( ( ( smoothstep( 0.6, 0.72, nodeVar8.y ) * nodeConst9 ) * 0.55 ) + 1.0 ) ) ) * vec3<f32>( mix( 1.0, ( ( ( nodeVar8.x * 0.4 ) + ( nodeVar8.y * 0.35 ) ) + 0.62 ), nodeConst9 ) ) );
		let nodeConst65 = floor( ( v_positionWorld.xz.y / 0.74 ) );
		let nodeConst66 = vec2<f32>( ( ( v_positionWorld.xz.x / 1.16 ) + ( fn5( u32( ( nodeConst65 + 3100.0 ) ) ) * 0.8 ) ), ( v_positionWorld.xz.y / 0.74 ) );
		let nodeConst67 = fn5( u32( ( ( ( floor( nodeConst66.x ) * 13.0 ) + ( nodeConst65 * 173.0 ) ) + 7700.0 ) ) );
		let nodeConst68 = ( fwidth( v_positionWorld.xz.x ) + fwidth( v_positionWorld.xz.y ) );
		let nodeConst69 = smoothstep( 0.55, 0.12, nodeConst68 );
		let nodeConst70 = mix( 0.5, nodeConst67, nodeConst69 );
		let nodeConst71 = ( fract( nodeConst66 ) - vec2<f32>( 0.5 ) );
		let nodeConst72 = ( ( 0.028 + ( nodeVar8.x * 0.03 ) ) * 1.0 );
		let nodeConst73 = max( ( ( abs( nodeConst71.x ) * 1.16 ) - ( 0.58 - nodeConst72 ) ), ( ( abs( nodeConst71.y ) * 0.74 ) - ( 0.37 - nodeConst72 ) ) );
		let nodeConst74 = ( smoothstep( ( ( nodeConst68 * -0.7 ) - 0.006 ), ( ( nodeConst68 * 0.7 ) + 0.006 ), nodeConst73 ) * nodeConst69 );
		let nodeConst75 = ( ( smoothstep( -0.05, -0.012, nodeConst73 ) * ( 1.0 - nodeConst74 ) ) * nodeConst9 );
		let nodeConst76 = fract( ( nodeConst67 * 71.0 ) );
		let nodeConst77 = vec4<f32>( mix( mix( ( ( mix( vec3<f32>( 0.15, 0.145, 0.135 ), vec3<f32>( 0.27, 0.25, 0.22 ), nodeConst70 ) * vec3<f32>( ( ( ( nodeVar8.x * 0.5 ) * nodeConst9 ) + ( 1.0 - ( nodeConst9 * 0.22 ) ) ) ) ) * vec3<f32>( ( ( nodeConst75 * 0.2 ) + 1.0 ) ) ), mix( vec3<f32>( 0.05, 0.056, 0.026 ), vec3<f32>( 0.085, 0.09, 0.038 ), nodeVar8.x ), nodeConst74 ), nodeConst64, ( step( 0.93, nodeConst76 ) * nodeConst69 ) ), smoothstep( 0.62, 0.52, ( ( ( nodeVar3.x * 0.5 ) + ( nodeVar4.x * 0.5 ) ) + ( ( nodeVar8.x - 0.5 ) * 0.12 ) ) ) );
		nodeVar0 = mix( ( mix( ( mix( ( ( ( ( ( nodeConst14 * vec3<f32>( ( ( ( ( ( ( smoothstep( 0.8, 0.95, nodeConst15 ) * ( 1.0 - smoothstep( 0.95, 1.0, nodeConst15 ) ) ) * 0.5 ) - ( smoothstep( 0.22, 0.0, nodeConst15 ) * 0.4 ) ) - ( smoothstep( 0.035, 0.0, abs( ( nodeVar11.y - 0.5 ) ) ) * 0.45 ) ) * nodeConst9 ) + 1.0 ) ) ) * vec3<f32>( mix( 1.0, ( ( nodeVar9.w * 0.6 ) + 0.7 ), nodeConst10 ) ) ) * vec3<f32>( ( 1.0 - ( ( ( smoothstep( 0.42, 0.14, ( max( ( abs( nodeVar12 ) - nodeVar16 ), ( abs( nodeVar22 ) - nodeVar20 ) ) + ( ( ( nodeVar8.x - 0.5 ) * 0.16 ) * nodeConst9 ) ) ) * nodeVar24 ) * ( 1.0 - nodeConst38 ) ) * 0.6 ) ) ) ) * vec3<f32>( ( 1.0 - ( ( ( smoothstep( -0.7, -0.02, nodeConst40 ) * step( nodeConst40, -0.01 ) ) * nodeConst41 ) * 0.6 ) ) ) ) * vec3<f32>( ( ( ( ( smoothstep( -0.02, 0.02, nodeConst40 ) * smoothstep( 0.1, 0.05, nodeConst40 ) ) * nodeConst41 ) * 0.7 ) + 1.0 ) ) ), ( vec3<f32>( 0.2, 0.185, 0.16 ) * vec3<f32>( ( ( nodeVar8.w * 0.5 ) + 0.75 ) ) ), ( ( step( max( ( abs( nodeVar12 ) - nodeVar16 ), ( abs( nodeVar22 ) - nodeVar20 ) ), ( ( ( ( nodeVar8.x - 0.5 ) * 0.1 ) * nodeConst9 ) + 0.12 ) ) * nodeVar24 ) * ( 1.0 - nodeConst38 ) ) ) * vec3<f32>( ( 1.0 - ( ( ( ( ( ( ( step( 0.0, nodeConst42 ) * smoothstep( 0.75, 0.0, nodeConst42 ) ) * smoothstep( 0.0, 0.1, nodeConst17.y ) ) * smoothstep( ( nodeVar16 * 1.15 ), ( nodeVar16 * 0.6 ), abs( nodeVar12 ) ) ) * ( ( nodeConst8 * 0.5 ) + 0.5 ) ) * nodeVar24 ) * nodeConst9 ) * 0.0 ) ) ) ), mix( mix( mix( vec3<f32>( 0.03, 0.03, 0.035 ), vec3<f32>( 0.12, 0.085, 0.05 ), nodeConst55 ), mix( ( nodeVar25 * vec3<f32>( ( ( ( ( smoothstep( 0.03, 0.06, abs( ( abs( ( fract( ( nodeConst54 * 2.0 ) ) - 0.5 ) ) - 0.5 ) ) ) * nodeConst9 ) + ( 1.0 - nodeConst9 ) ) * 0.5 ) + 0.5 ) ) ), vec3<f32>( 0.03, 0.03, 0.035 ), nodeConst57 ), nodeVar21 ), ( ( ( vec3<f32>( 0.2, 0.185, 0.16 ) * vec3<f32>( ( ( nodeVar8.w * 0.4 ) + 0.75 ) ) ) * vec3<f32>( nodeVar27 ) ) * vec3<f32>( ( 1.0 - ( nodeConst60 * 0.5 ) ) ) ), nodeConst61 ), nodeConst38 ) * vec3<f32>( nodeConst62 ) ), mix( nodeConst64, ( nodeConst77.xyz * vec3<f32>( nodeConst62 ) ), ( nodeConst77.w * step( 0.985, normalWorldGeometry.y ) ) ), smoothstep( 0.45, 0.78, ( normalWorldGeometry.y + ( ( nodeVar4.x - 0.5 ) * 0.7 ) ) ) );

	} else {

		let nodeConst78 = ( ( nodeVarying9 == 80.0 ) && ( nodeConst3 == 16.0 ) );

		if ( nodeConst78 ) {

			let nodeConst79 = ( nodeVarying10 * vec4<f32>( 255.0 ) );
			let nodeConst80 = floor( nodeVarying11 );
			let nodeConst81 = floor( ( nodeConst79.w + 0.5 ) );
			let nodeConst82 = floor( ( nodeConst81 * 1.7 ) );

			if ( nodeConst78 ) {

				nodeVar31 = nodeVarying9;

			} else {

				nodeVar31 = nodeConst3;

			}

			let nodeConst83 = ( nodeVar31 > 79.5 );

			if ( nodeConst83 ) {

				nodeVar30 = ( v_positionWorld.y / 3.2 );

			} else {

				nodeVar30 = ( ( v_positionWorld.y / 3.0 ) - ( ( nodeVar31 - 64.0 ) / 12.0 ) );

			}

			let nodeConst84 = floor( nodeVar30 );
			nodeVar32 = fn5( u32( ( ( ( ( floor( ( ( nodeConst80 + nodeConst82 ) / 4.0 ) ) * 13.0 ) + ( floor( ( ( nodeConst84 + ( nodeConst81 * 3.0 ) ) / 7.0 ) ) * 71.0 ) ) + ( nodeConst81 * 29.0 ) ) + 1700.0 ) ) );
			let nodeConst85 = dot( nodeUniform5.value[ i32( floor( ( nodeConst79.y + 0.5 ) ) ) ].xyz, vec3<f32>( 0.3, 0.55, 0.15 ) );
			let nodeConst86 = fract( ( nodeVar32 * 7.0 ) );

			if ( ( ( nodeConst86 * 8.0 ) > 7.0 ) ) {

				nodeVar33 = vec3<f32>( 0.84, 0.84, 0.82 );

			} else {


				if ( ( ( nodeConst86 * 8.0 ) > 6.0 ) ) {

					nodeVar34 = vec3<f32>( 0.36, 0.68, 0.7 );

				} else {


					if ( ( ( nodeConst86 * 8.0 ) > 5.0 ) ) {

						nodeVar35 = vec3<f32>( 0.86, 0.42, 0.32 );

					} else {


						if ( ( ( nodeConst86 * 8.0 ) > 4.0 ) ) {

							nodeVar36 = vec3<f32>( 1.02, 0.94, 0.74 );

						} else {


							if ( ( ( nodeConst86 * 8.0 ) > 3.0 ) ) {

								nodeVar37 = vec3<f32>( 0.52, 0.72, 0.96 );

							} else {


								if ( ( ( nodeConst86 * 8.0 ) > 2.0 ) ) {

									nodeVar38 = vec3<f32>( 1.0, 0.6, 0.54 );

								} else {


									if ( ( ( nodeConst86 * 8.0 ) > 1.0 ) ) {

										nodeVar39 = vec3<f32>( 0.5, 0.82, 0.66 );

									} else {

										nodeVar39 = vec3<f32>( 1.02, 0.72, 0.36 );

									}

									nodeVar38 = nodeVar39;

								}

								nodeVar37 = nodeVar38;

							}

							nodeVar36 = nodeVar37;

						}

						nodeVar35 = nodeVar36;

					}

					nodeVar34 = nodeVar35;

				}

				nodeVar33 = nodeVar34;

			}

			let nodeConst87 = smoothstep( 70.0, 300.0, v_positionWorld.y );
			let nodeConst88 = mix( ( nodeUniform5.value[ i32( floor( ( nodeConst79.y + 0.5 ) ) ) ].xyz * vec3<f32>( ( ( fract( ( nodeVar32 * 19.0 ) ) * 0.35 ) + 0.62 ) ) ), ( ( vec3<f32>( max( nodeConst85, 0.16 ) ) * nodeVar33 ) * vec3<f32>( ( ( fract( ( nodeVar32 * 23.0 ) ) * 0.5 ) + 0.95 ) ) ), ( ( nodeConst87 * 0.6 ) + 0.32 ) );
			normalWorldGeometry = normalize( v_normalWorldGeometry );
			let nodeConst89 = ( ( v_positionWorld.xz - ( normalWorldGeometry.xz * vec2<f32>( 0.7 ) ) ) / vec2<f32>( 26.0 ) );
			let nodeConst90 = floor( vec2<f32>( ( nodeConst89.x + ( cos( ( nodeConst89.x * 2.3 ) ) * 0.16 ) ), ( nodeConst89.y + ( cos( ( nodeConst89.y * 2.3 ) ) * 0.16 ) ) ) );
			nodeVar40 = fn5( u32( ( ( ( ( nodeConst90.x + 400.0 ) * 131.0 ) + ( nodeConst90.y + 400.0 ) ) + 5200.0 ) ) );
			let nodeConst91 = ( mix( vec3<f32>( 1.12, 1.0, 0.84 ), vec3<f32>( 0.92, 1.0, 1.025 ), fract( ( nodeVar40 * 19.0 ) ) ) * vec3<f32>( ( ( dot( nodeConst88, vec3<f32>( 0.3, 0.55, 0.15 ) ) * 0.74 ) + 0.047 ) ) );
			let nodeConst5 = abs( normalWorldGeometry );
			let nodeConst6 = ( nodeConst5.y > 0.6 );

			if ( nodeConst6 ) {

				nodeVar41 = v_positionWorld.xz;

			} else {


				if ( ( nodeConst5.x > nodeConst5.z ) ) {

					nodeVar42 = v_positionWorld.z;

				} else {

					nodeVar42 = v_positionWorld.x;

				}

				nodeVar41 = vec2<f32>( nodeVar42, v_positionWorld.y );

			}

			let nodeConst7 = vec2<f32>( ( ( nodeVar41.x * 0.81 ) - ( nodeVar41.y * 0.59 ) ), ( ( nodeVar41.x * 0.59 ) + ( nodeVar41.y * 0.81 ) ) );
			nodeVar3 = textureSample( nodeUniform0, nodeUniform0_sampler, ( nodeConst7 * vec2<f32>( 0.021 ) ) );
			nodeVar4 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 0.13 ) ) + vec2<f32>( 0.31, 0.17 ) ) );
			nodeVar8 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 0.37 ) ) + vec2<f32>( 0.53, 0.29 ) ) );
			let nodeConst9 = smoothstep( 45.0, 6.0, length( ( v_positionWorld - render.cameraPosition ) ) );
			nodeVar9 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 1.9 ) ) + vec2<f32>( 0.17, 0.71 ) ) );
			let nodeConst10 = smoothstep( 18.0, 4.0, length( ( v_positionWorld - render.cameraPosition ) ) );
			let nodeConst11 = smoothstep( 0.4, 0.68, ( ( ( nodeVar3.x * 0.6 ) + ( nodeVar4.x * 0.4 ) ) + ( ( ( ( nodeVar8.y - 0.5 ) * nodeConst9 ) + ( ( nodeVar9.x - 0.5 ) * nodeConst10 ) ) * 0.2 ) ) );
			nodeVar43 = fn5( u32( ( ( ( ( nodeConst80 * 3.0 ) + ( nodeConst84 * 127.0 ) ) + ( nodeConst81 * 31.0 ) ) + 500.0 ) ) );
			let nodeConst92 = step( 0.1, fract( ( nodeVar43 * 17.0 ) ) );
			let nodeConst93 = max( fwidth( v_positionWorld.y ), 0.02 );

			if ( ( step( 0.8, fract( ( nodeVar43 * 53.0 ) ) ) > 0.5 ) ) {

				nodeVar44 = fract( ( nodeVar43 * 131.0 ) );

			} else {

				nodeVar44 = fract( ( nodeVar32 * 37.0 ) );

			}

			nodeVar45 = nodeVar44;
			let nodeConst94 = step( nodeVar45, 0.24 );
			let nodeConst95 = ( step( 0.24, nodeVar45 ) * step( nodeVar45, 0.5 ) );
			let nodeConst96 = ( step( 0.5, nodeVar45 ) * step( nodeVar45, 0.78 ) );
			let nodeConst97 = step( 0.78, nodeVar45 );
			nodeVar46 = ( ( ( ( ( nodeConst94 * 0.3 ) + ( nodeConst95 * 0.14 ) ) + ( nodeConst96 * 0.16 ) ) + ( nodeConst97 * 0.32 ) ) + ( fract( ( nodeVar32 * 91.0 ) ) * 0.06 ) );
			let nodeConst98 = fract( nodeVarying11 );
			nodeVar47 = ( ( ( ( nodeConst94 * 0.68 ) + ( nodeConst95 * 0.84 ) ) + ( nodeConst96 * 0.82 ) ) + ( nodeConst97 * 0.66 ) );
			nodeVar48 = ( max( ( nodeVar46 - nodeConst98 ), ( nodeConst98 - nodeVar47 ) ) * 2.9 );
			nodeVar49 = ( ( ( ( nodeConst94 * 1.3 ) + ( nodeConst95 * 0.92 ) ) + ( nodeConst96 * 0.12 ) ) + ( nodeConst97 * 0.8 ) );

			if ( nodeConst83 ) {

				nodeVar50 = 3.2;

			} else {

				nodeVar50 = 3.0;

			}

			let nodeConst99 = ( fract( nodeVar30 ) * nodeVar50 );
			nodeVar51 = ( 2.36 + ( fract( ( nodeVar32 * 57.0 ) ) * 0.2 ) );
			nodeVar52 = max( nodeVar48, max( ( nodeVar49 - nodeConst99 ), ( nodeConst99 - nodeVar51 ) ) );
			let nodeConst100 = smoothstep( mix( 0.5, 0.545, nodeConst9 ), mix( 0.6, 0.555, nodeConst9 ), ( ( ( nodeVar3.y * 0.7 ) + ( nodeVar4.y * 0.3 ) ) + ( ( ( ( nodeVar8.x - 0.5 ) * nodeConst9 ) + ( ( ( nodeVar9.x - 0.5 ) * nodeConst10 ) * 0.8 ) ) * 0.16 ) ) );
			limeRepair = ( ( step( 0.62, fract( ( nodeVar43 * 291.0 ) ) ) * nodeConst92 ) * smoothstep( ( nodeConst93 + 0.31 ), -0.08, ( nodeVar52 + ( ( nodeConst100 - 0.5 ) * 0.23 ) ) ) );
			let nodeConst101 = ( fract( ( ( ( nodeConst90.x + ( nodeConst90.y * 2.0 ) ) + 801.0 ) / 4.0 ) ) + 0.01 );

			if ( ( ( nodeConst101 * 4.0 ) > 3.0 ) ) {

				nodeVar53 = vec3<f32>( 0.25, 0.255, 0.275 );

			} else {


				if ( ( ( nodeConst101 * 4.0 ) > 2.0 ) ) {

					nodeVar54 = vec3<f32>( 0.13, 0.3, 0.3 );

				} else {


					if ( ( ( nodeConst101 * 4.0 ) > 1.0 ) ) {

						nodeVar55 = vec3<f32>( 0.3, 0.115, 0.07 );

					} else {

						nodeVar55 = vec3<f32>( 0.66, 0.6, 0.49 );

					}

					nodeVar54 = nodeVar55;

				}

				nodeVar53 = nodeVar54;

			}

			let nodeConst102 = max( fwidth( nodeVarying11 ), 0.004 );
			nodeVar56 = smoothstep( 0.07, 0.17, nodeConst102 );
			let nodeConst103 = mix( ( mix( nodeConst88, nodeConst91, ( ( ( ( fract( ( nodeVar32 * 71.0 ) ) * 0.19 ) + 0.42 ) + ( nodeConst11 * 0.21 ) ) * ( 1.0 - ( limeRepair * 0.68 ) ) ) ) * vec3<f32>( ( ( limeRepair * 0.22 ) + 0.99 ) ) ), ( ( nodeVar53 * vec3<f32>( ( ( fract( ( nodeVar40 * 31.0 ) ) * 0.7 ) + 0.65 ) ) ) * vec3<f32>( ( ( min( nodeConst85, 0.5 ) * 0.9 ) + 0.72 ) ) ), ( nodeVar56 * 0.84 ) );
			let nodeConst104 = ( nodeConst99 / 0.15 );
			let nodeConst105 = fwidth( nodeConst104 );

			if ( ( nodeConst5.x > nodeConst5.z ) ) {

				nodeVar57 = v_positionWorld.z;

			} else {

				nodeVar57 = v_positionWorld.x;

			}

			let nodeConst106 = ( ( nodeVar57 / 0.42 ) + ( tsl_mod_float( floor( nodeConst104 ), 2.0 ) * 0.5 ) );
			let nodeConst107 = fwidth( nodeConst106 );
			let nodeConst108 = floor( ( nodeConst81 * 1.7 ) );
			let nodeConst109 = fn5( u32( ( ( ( ( floor( ( ( nodeConst80 + nodeConst108 ) / 4.0 ) ) * 13.0 ) + ( floor( ( ( nodeConst84 + ( nodeConst81 * 3.0 ) ) / 7.0 ) ) * 71.0 ) ) + ( nodeConst81 * 29.0 ) ) + 1700.0 ) ) );
			nodeVar58 = vec3<f32>( 1.0, 1.0, 1.0 );
			nodeVar59 = vec4<f32>( ( nodeVar49 - nodeConst99 ), nodeVar48, ( nodeConst102 * 2.9 ), nodeConst93 );
			let nodeConst110 = ( 1.0 - nodeVar56 );
			nodeVar60 = vec3<f32>( nodeVar43, nodeConst11, ( ( ( nodeConst110 * nodeConst92 ) * ( 1.0 - nodeConst96 ) ) * smoothstep( -0.23, 0.025, ( nodeVar49 - nodeConst99 ) ) ) );

			if ( ( nodeVar60.z > 0.015 ) ) {

				nodeVar61 = max( nodeVar59.x, 0.0 );
				nodeVar62 = ( ( fract( ( nodeVar60.x * 59.0 ) ) * 0.064 ) + 0.035 );
				nodeVar63 = ( nodeVar62 + nodeVar59.z );
				sillRun = ( ( ( smoothstep( nodeVar63, 0.0, abs( ( ( nodeVar59.y + ( ( ( nodeVar60.y - 0.5 ) * 0.052 ) + ( ( fract( ( nodeVar60.x * 91.0 ) ) - 0.5 ) * 0.12 ) ) ) - 0.048 ) ) ) * ( nodeVar62 / nodeVar63 ) ) * smoothstep( ( ( fract( ( nodeVar60.x * 119.0 ) ) * 1.64 ) + 0.45 ), 0.03, nodeVar61 ) ) * ( ( nodeVar60.y * 0.79 ) + 0.39 ) );
				sillShadow = ( smoothstep( ( nodeVar59.w + 0.37 ), 0.01, nodeVar61 ) * smoothstep( ( nodeVar59.z + 0.17 ), -0.02, nodeVar59.y ) );
				nodeVar58 = ( vec3<f32>( 1.0 ) - min( ( ( ( ( vec3<f32>( 0.37, 0.57, 0.64 ) * vec3<f32>( sillRun ) ) + ( vec3<f32>( 0.46, 0.44, 0.4 ) * vec3<f32>( sillShadow ) ) ) * vec3<f32>( nodeVar60.z ) ) * vec3<f32>( smoothstep( ( - nodeVar59.w ), nodeVar59.w, nodeVar59.x ) ) ), vec3<f32>( 0.79 ) ) );
				

			}

			leakingJoint = ( ( smoothstep( ( ( nodeConst102 * 2.9 ) + 0.32 ), 0.01, ( ( abs( ( fract( ( ( ( ( nodeConst80 + nodeConst82 ) + nodeConst98 ) * 0.5 ) + 0.5 ) ) - 0.5 ) ) * 5.8 ) + ( ( nodeConst11 - 0.5 ) * 0.15 ) ) ) * ( ( nodeConst11 * 0.28 ) + 0.22 ) ) * nodeConst110 );
			let nodeConst111 = ( nodeVar46 + 0.04 );
			let nodeConst112 = ( nodeConst102 + 0.03 );
			let nodeConst113 = ( nodeVar47 - 0.04 );
			let nodeConst114 = ( nodeVar50 - 0.05 );
			let nodeConst115 = ( nodeVar50 + 1.0 );
			let nodeConst116 = ( fract( ( ( ( nodeConst80 + nodeConst108 ) + nodeConst98 ) / 4.0 ) ) * 4.0 );
			let nodeConst117 = mix( ( ( ( ( mix( nodeConst103, mix( vec3<f32>( 0.2, 0.105, 0.075 ), vec3<f32>( 0.24, 0.22, 0.19 ), ( max( mix( ( 1.0 - smoothstep( 0.08, ( nodeConst105 + 0.08 ), abs( ( fract( nodeConst104 ) - 0.5 ) ) ) ), 0.16, smoothstep( 0.25, 0.8, nodeConst105 ) ), mix( ( 1.0 - smoothstep( 0.035, ( nodeConst107 + 0.035 ), abs( ( fract( nodeConst106 ) - 0.5 ) ) ) ), 0.07, smoothstep( 0.25, 0.8, nodeConst107 ) ) ) * ( ( nodeConst10 * 0.6 ) + 0.2 ) ) ), ( ( ( nodeConst100 * ( 1.0 - ( nodeVar56 * 0.8 ) ) ) * ( 1.0 - ( limeRepair * 0.65 ) ) ) * mix( 0.45, 0.8, fract( ( nodeConst109 * 73.0 ) ) ) ) ) * nodeVar58 ) * vec3<f32>( ( ( 1.0 - leakingJoint ) - ( ( smoothstep( 0.39, 0.035, ( nodeVar50 - nodeConst99 ) ) * nodeConst110 ) * 0.24 ) ) ) ) * vec3<f32>( ( 1.0 - ( ( ( ( ( smoothstep( ( nodeConst111 - nodeConst112 ), ( nodeConst111 + nodeConst112 ), nodeConst98 ) * ( 1.0 - smoothstep( ( nodeConst113 - nodeConst112 ), ( nodeConst113 + nodeConst112 ), nodeConst98 ) ) ) * smoothstep( 0.0, 1.1, nodeConst99 ) ) * step( nodeConst99, ( nodeVar49 - 0.08 ) ) ) * nodeConst92 ) * 0.34 ) ) ) ) * vec3<f32>( ( 1.0 - ( max( ( smoothstep( ( -0.1 - nodeConst93 ), ( -0.1 + nodeConst93 ), nodeConst99 ) * ( 1.0 - smoothstep( ( 0.14 - nodeConst93 ), ( 0.14 + nodeConst93 ), nodeConst99 ) ) ), ( smoothstep( ( nodeConst114 - nodeConst93 ), ( nodeConst114 + nodeConst93 ), nodeConst99 ) * ( 1.0 - smoothstep( ( nodeConst115 - nodeConst93 ), ( nodeConst115 + nodeConst93 ), nodeConst99 ) ) ) ) * ( ( nodeVar56 * 0.24 ) + 0.26 ) ) ) ) ), vec3<f32>( 0.1, 0.09, 0.085 ), ( max( ( smoothstep( ( -1.0 - nodeConst102 ), ( -1.0 + nodeConst102 ), nodeConst116 ) * ( 1.0 - smoothstep( ( 0.035 - nodeConst102 ), ( 0.035 + nodeConst102 ), nodeConst116 ) ) ), ( ( smoothstep( ( 2.02 - nodeConst102 ), ( 2.02 + nodeConst102 ), nodeConst116 ) * ( 1.0 - smoothstep( ( 2.05 - nodeConst102 ), ( 2.05 + nodeConst102 ), nodeConst116 ) ) ) * step( 0.5, fract( ( nodeConst109 * 41.0 ) ) ) ) ) * 0.75 ) );
			let nodeConst118 = ( max( fwidth( nodeVar57 ), 0.02 ) * 0.5 );
			let nodeConst119 = ( nodeVar57 / 26.0 );
			nodeVar64 = ( ( fract( ( nodeConst119 + ( cos( ( nodeConst119 * 2.3 ) ) * 0.16 ) ) ) - 0.5 ) * 26.0 );
			let nodeConst120 = ( smoothstep( ( 12.2 - nodeConst118 ), ( 12.2 + nodeConst118 ), abs( nodeVar64 ) ) * nodeVar56 );
			let nodeConst121 = min( mix( nodeConst117, ( nodeConst117 * vec3<f32>( 0.09 ) ), nodeConst120 ), vec3<f32>( 0.9 ) );
			nodeVar6 = textureSample( nodeUniform0, nodeUniform0_sampler, vec2<f32>( ( ( nodeVar57 * 0.053 ) + ( nodeVar4.y * 0.012 ) ), ( v_positionWorld.y * 0.011 ) ) );

			if ( nodeConst6 ) {

				nodeVar65 = 0.0;

			} else {

				nodeVar65 = 1.0;

			}

			let nodeConst8 = ( ( smoothstep( 0.5, 0.85, nodeVar6.z ) * smoothstep( 0.42, 0.62, mix( nodeVar3.y, nodeVar4.x, 0.45 ) ) ) * nodeVar65 );
			let nodeConst62 = ( mix( 1.0, ( ( nodeVar8.w * 0.34 ) + 0.8 ), nodeConst9 ) * mix( 1.0, ( ( ( nodeVar9.w * 0.3 ) + ( nodeVar9.x * 0.36 ) ) + 0.68 ), nodeConst10 ) );
			nodeVar29 = mix( ( ( ( ( nodeConst121 * mix( vec3<f32>( 1.06, 1.05, 1.03 ), vec3<f32>( 0.6, 0.6, 0.56 ), nodeConst11 ) ) * vec3<f32>( ( 1.0 - ( nodeConst8 * 0.42 ) ) ) ) * vec3<f32>( ( ( nodeVar4.w * 0.16 ) + 0.92 ) ) ) * vec3<f32>( nodeConst62 ) ), ( nodeConst121 * vec3<f32>( 0.84 ) ), ( nodeVar56 * 0.75 ) );

		} else {

			let nodeConst122 = ( ( nodeConst3 > 63.5 ) && ( nodeConst3 < 79.5 ) );
			let nodeConst123 = ( nodeConst3 > 79.5 );

			if ( ( nodeConst122 || nodeConst123 ) ) {

				normalWorldGeometry = normalize( v_normalWorldGeometry );
				let nodeConst5 = abs( normalWorldGeometry );
				let nodeConst6 = ( nodeConst5.y > 0.6 );

				if ( nodeConst6 ) {

					let nodeConst79 = ( nodeVarying10 * vec4<f32>( 255.0 ) );
					let nodeConst81 = floor( ( nodeConst79.w + 0.5 ) );
					let nodeConst124 = fract( ( fn5( u32( ( ( nodeConst81 * 17.0 ) + 4100.0 ) ) ) * 3.0 ) );

					if ( ( ( nodeConst124 * 6.0 ) > 5.0 ) ) {

						nodeVar68 = vec3<f32>( 0.44, 0.3, 0.17 );

					} else {


						if ( ( ( nodeConst124 * 6.0 ) > 4.0 ) ) {

							nodeVar69 = vec3<f32>( 0.16, 0.26, 0.36 );

						} else {


							if ( ( ( nodeConst124 * 6.0 ) > 3.0 ) ) {

								nodeVar70 = vec3<f32>( 0.36, 0.34, 0.3 );

							} else {


								if ( ( ( nodeConst124 * 6.0 ) > 2.0 ) ) {

									nodeVar71 = vec3<f32>( 0.21, 0.2, 0.19 );

								} else {


									if ( ( ( nodeConst124 * 6.0 ) > 1.0 ) ) {

										nodeVar72 = vec3<f32>( 0.2, 0.3, 0.22 );

									} else {

										nodeVar72 = vec3<f32>( 0.42, 0.16, 0.1 );

									}

									nodeVar71 = nodeVar72;

								}

								nodeVar70 = nodeVar71;

							}

							nodeVar69 = nodeVar70;

						}

						nodeVar68 = nodeVar69;

					}

					let nodeConst125 = ( v_positionWorld.xz / vec2<f32>( 1.1, 4.2 ) );
					let nodeConst126 = floor( nodeConst125 );
					let nodeConst127 = fn5( u32( ( ( ( ( nodeConst126.x * 7.0 ) + ( nodeConst126.y * 131.0 ) ) + nodeConst81 ) + 9000.0 ) ) );
					let nodeConst128 = fwidth( v_positionWorld.xz );
					let nodeConst129 = ( nodeConst128.x / 1.1 );
					let nodeConst130 = ( nodeConst128.y / 4.2 );
					let nodeConst131 = ( mix( mix( ( nodeUniform5.value[ i32( floor( ( nodeConst79.y + 0.5 ) ) ) ].xyz * vec3<f32>( 0.7 ) ), ( nodeVar68 * vec3<f32>( ( ( nodeConst127 * 0.45 ) + 0.78 ) ) ), ( ( smoothstep( 70.0, 300.0, v_positionWorld.y ) * 0.5 ) + 0.35 ) ), vec3<f32>( 0.13, 0.13, 0.135 ), ( step( 0.9, nodeConst127 ) * 0.7 ) ) * vec3<f32>( ( 1.0 - ( ( max( mix( ( 1.0 - smoothstep( 0.0175, ( nodeConst129 + 0.0175 ), abs( ( fract( nodeConst125.x ) - 0.5 ) ) ) ), 0.035, smoothstep( 0.25, 0.8, nodeConst129 ) ), mix( ( 1.0 - smoothstep( 0.006, ( nodeConst130 + 0.006 ), abs( ( fract( nodeConst125.y ) - 0.5 ) ) ) ), 0.012, smoothstep( 0.25, 0.8, nodeConst130 ) ) ) * smoothstep( 0.5, 0.1, ( fwidth( v_positionWorld.x ) + fwidth( v_positionWorld.z ) ) ) ) * 0.45 ) ) ) );

					if ( nodeConst6 ) {

						nodeVar73 = v_positionWorld.xz;

					} else {


						if ( ( nodeConst5.x > nodeConst5.z ) ) {

							nodeVar74 = v_positionWorld.z;

						} else {

							nodeVar74 = v_positionWorld.x;

						}

						nodeVar73 = vec2<f32>( nodeVar74, v_positionWorld.y );

					}

					let nodeConst7 = vec2<f32>( ( ( nodeVar73.x * 0.81 ) - ( nodeVar73.y * 0.59 ) ), ( ( nodeVar73.x * 0.59 ) + ( nodeVar73.y * 0.81 ) ) );
					nodeVar4 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 0.13 ) ) + vec2<f32>( 0.31, 0.17 ) ) );
					nodeVar3 = textureSample( nodeUniform0, nodeUniform0_sampler, ( nodeConst7 * vec2<f32>( 0.021 ) ) );
					nodeVar8 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 0.37 ) ) + vec2<f32>( 0.53, 0.29 ) ) );
					let nodeConst9 = smoothstep( 45.0, 6.0, length( ( v_positionWorld - render.cameraPosition ) ) );
					nodeVar9 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 1.9 ) ) + vec2<f32>( 0.17, 0.71 ) ) );
					let nodeConst10 = smoothstep( 18.0, 4.0, length( ( v_positionWorld - render.cameraPosition ) ) );
					let nodeConst11 = smoothstep( 0.4, 0.68, ( ( ( nodeVar3.x * 0.6 ) + ( nodeVar4.x * 0.4 ) ) + ( ( ( ( nodeVar8.y - 0.5 ) * nodeConst9 ) + ( ( nodeVar9.x - 0.5 ) * nodeConst10 ) ) * 0.2 ) ) );

					if ( ( nodeConst5.x > nodeConst5.z ) ) {

						nodeVar75 = v_positionWorld.z;

					} else {

						nodeVar75 = v_positionWorld.x;

					}

					nodeVar6 = textureSample( nodeUniform0, nodeUniform0_sampler, vec2<f32>( ( ( nodeVar75 * 0.053 ) + ( nodeVar4.y * 0.012 ) ), ( v_positionWorld.y * 0.011 ) ) );

					if ( nodeConst6 ) {

						nodeVar76 = 0.0;

					} else {

						nodeVar76 = 1.0;

					}

					let nodeConst8 = ( ( smoothstep( 0.5, 0.85, nodeVar6.z ) * smoothstep( 0.42, 0.62, mix( nodeVar3.y, nodeVar4.x, 0.45 ) ) ) * nodeVar76 );
					let nodeConst62 = ( mix( 1.0, ( ( nodeVar8.w * 0.34 ) + 0.8 ), nodeConst9 ) * mix( 1.0, ( ( ( nodeVar9.w * 0.3 ) + ( nodeVar9.x * 0.36 ) ) + 0.68 ), nodeConst10 ) );
					nodeVar67 = ( ( ( ( ( mix( nodeConst131, ( ( nodeConst131 * vec3<f32>( 1.35 ) ) + vec3<f32>( 0.05 ) ), ( smoothstep( 0.06, 0.015, abs( ( nodeVar4.x - 0.5 ) ) ) * 0.6 ) ) * vec3<f32>( ( 1.0 - ( smoothstep( 0.62, 0.72, ( ( nodeConst11 * 0.6 ) + ( nodeVar4.x * 0.45 ) ) ) * 0.35 ) ) ) ) * mix( vec3<f32>( 1.06, 1.05, 1.03 ), vec3<f32>( 0.6, 0.6, 0.56 ), nodeConst11 ) ) * vec3<f32>( ( 1.0 - ( nodeConst8 * 0.42 ) ) ) ) * vec3<f32>( ( ( nodeVar4.w * 0.16 ) + 0.92 ) ) ) * vec3<f32>( nodeConst62 ) );

				} else {

					let nodeConst79 = ( nodeVarying10 * vec4<f32>( 255.0 ) );
					let nodeConst80 = floor( nodeVarying11 );
					let nodeConst81 = floor( ( nodeConst79.w + 0.5 ) );
					let nodeConst82 = floor( ( nodeConst81 * 1.7 ) );

					if ( nodeConst78 ) {

						nodeVar78 = nodeVarying9;

					} else {

						nodeVar78 = nodeConst3;

					}

					let nodeConst83 = ( nodeVar78 > 79.5 );

					if ( nodeConst83 ) {

						nodeVar77 = ( v_positionWorld.y / 3.2 );

					} else {

						nodeVar77 = ( ( v_positionWorld.y / 3.0 ) - ( ( nodeVar78 - 64.0 ) / 12.0 ) );

					}

					let nodeConst84 = floor( nodeVar77 );
					nodeVar32 = fn5( u32( ( ( ( ( floor( ( ( nodeConst80 + nodeConst82 ) / 4.0 ) ) * 13.0 ) + ( floor( ( ( nodeConst84 + ( nodeConst81 * 3.0 ) ) / 7.0 ) ) * 71.0 ) ) + ( nodeConst81 * 29.0 ) ) + 1700.0 ) ) );
					let nodeConst85 = dot( nodeUniform5.value[ i32( floor( ( nodeConst79.y + 0.5 ) ) ) ].xyz, vec3<f32>( 0.3, 0.55, 0.15 ) );
					let nodeConst86 = fract( ( nodeVar32 * 7.0 ) );

					if ( ( ( nodeConst86 * 8.0 ) > 7.0 ) ) {

						nodeVar79 = vec3<f32>( 0.84, 0.84, 0.82 );

					} else {


						if ( ( ( nodeConst86 * 8.0 ) > 6.0 ) ) {

							nodeVar80 = vec3<f32>( 0.36, 0.68, 0.7 );

						} else {


							if ( ( ( nodeConst86 * 8.0 ) > 5.0 ) ) {

								nodeVar81 = vec3<f32>( 0.86, 0.42, 0.32 );

							} else {


								if ( ( ( nodeConst86 * 8.0 ) > 4.0 ) ) {

									nodeVar82 = vec3<f32>( 1.02, 0.94, 0.74 );

								} else {


									if ( ( ( nodeConst86 * 8.0 ) > 3.0 ) ) {

										nodeVar83 = vec3<f32>( 0.52, 0.72, 0.96 );

									} else {


										if ( ( ( nodeConst86 * 8.0 ) > 2.0 ) ) {

											nodeVar84 = vec3<f32>( 1.0, 0.6, 0.54 );

										} else {


											if ( ( ( nodeConst86 * 8.0 ) > 1.0 ) ) {

												nodeVar85 = vec3<f32>( 0.5, 0.82, 0.66 );

											} else {

												nodeVar85 = vec3<f32>( 1.02, 0.72, 0.36 );

											}

											nodeVar84 = nodeVar85;

										}

										nodeVar83 = nodeVar84;

									}

									nodeVar82 = nodeVar83;

								}

								nodeVar81 = nodeVar82;

							}

							nodeVar80 = nodeVar81;

						}

						nodeVar79 = nodeVar80;

					}

					let nodeConst87 = smoothstep( 70.0, 300.0, v_positionWorld.y );
					let nodeConst88 = mix( ( nodeUniform5.value[ i32( floor( ( nodeConst79.y + 0.5 ) ) ) ].xyz * vec3<f32>( ( ( fract( ( nodeVar32 * 19.0 ) ) * 0.35 ) + 0.62 ) ) ), ( ( vec3<f32>( max( nodeConst85, 0.16 ) ) * nodeVar79 ) * vec3<f32>( ( ( fract( ( nodeVar32 * 23.0 ) ) * 0.5 ) + 0.95 ) ) ), ( ( nodeConst87 * 0.6 ) + 0.32 ) );
					let nodeConst89 = ( ( v_positionWorld.xz - ( normalWorldGeometry.xz * vec2<f32>( 0.7 ) ) ) / vec2<f32>( 26.0 ) );
					let nodeConst90 = floor( vec2<f32>( ( nodeConst89.x + ( cos( ( nodeConst89.x * 2.3 ) ) * 0.16 ) ), ( nodeConst89.y + ( cos( ( nodeConst89.y * 2.3 ) ) * 0.16 ) ) ) );
					nodeVar40 = fn5( u32( ( ( ( ( nodeConst90.x + 400.0 ) * 131.0 ) + ( nodeConst90.y + 400.0 ) ) + 5200.0 ) ) );
					let nodeConst91 = ( mix( vec3<f32>( 1.12, 1.0, 0.84 ), vec3<f32>( 0.92, 1.0, 1.025 ), fract( ( nodeVar40 * 19.0 ) ) ) * vec3<f32>( ( ( dot( nodeConst88, vec3<f32>( 0.3, 0.55, 0.15 ) ) * 0.74 ) + 0.047 ) ) );

					if ( nodeConst6 ) {

						nodeVar86 = v_positionWorld.xz;

					} else {


						if ( ( nodeConst5.x > nodeConst5.z ) ) {

							nodeVar87 = v_positionWorld.z;

						} else {

							nodeVar87 = v_positionWorld.x;

						}

						nodeVar86 = vec2<f32>( nodeVar87, v_positionWorld.y );

					}

					let nodeConst7 = vec2<f32>( ( ( nodeVar86.x * 0.81 ) - ( nodeVar86.y * 0.59 ) ), ( ( nodeVar86.x * 0.59 ) + ( nodeVar86.y * 0.81 ) ) );
					nodeVar3 = textureSample( nodeUniform0, nodeUniform0_sampler, ( nodeConst7 * vec2<f32>( 0.021 ) ) );
					nodeVar4 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 0.13 ) ) + vec2<f32>( 0.31, 0.17 ) ) );
					nodeVar8 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 0.37 ) ) + vec2<f32>( 0.53, 0.29 ) ) );
					let nodeConst9 = smoothstep( 45.0, 6.0, length( ( v_positionWorld - render.cameraPosition ) ) );
					nodeVar9 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 1.9 ) ) + vec2<f32>( 0.17, 0.71 ) ) );
					let nodeConst10 = smoothstep( 18.0, 4.0, length( ( v_positionWorld - render.cameraPosition ) ) );
					let nodeConst11 = smoothstep( 0.4, 0.68, ( ( ( nodeVar3.x * 0.6 ) + ( nodeVar4.x * 0.4 ) ) + ( ( ( ( nodeVar8.y - 0.5 ) * nodeConst9 ) + ( ( nodeVar9.x - 0.5 ) * nodeConst10 ) ) * 0.2 ) ) );
					nodeVar43 = fn5( u32( ( ( ( ( nodeConst80 * 3.0 ) + ( nodeConst84 * 127.0 ) ) + ( nodeConst81 * 31.0 ) ) + 500.0 ) ) );
					let nodeConst92 = step( 0.1, fract( ( nodeVar43 * 17.0 ) ) );
					let nodeConst93 = max( fwidth( v_positionWorld.y ), 0.02 );

					if ( ( step( 0.8, fract( ( nodeVar43 * 53.0 ) ) ) > 0.5 ) ) {

						nodeVar88 = fract( ( nodeVar43 * 131.0 ) );

					} else {

						nodeVar88 = fract( ( nodeVar32 * 37.0 ) );

					}

					nodeVar45 = nodeVar88;
					let nodeConst94 = step( nodeVar45, 0.24 );
					let nodeConst95 = ( step( 0.24, nodeVar45 ) * step( nodeVar45, 0.5 ) );
					let nodeConst96 = ( step( 0.5, nodeVar45 ) * step( nodeVar45, 0.78 ) );
					let nodeConst97 = step( 0.78, nodeVar45 );
					nodeVar46 = ( ( ( ( ( nodeConst94 * 0.3 ) + ( nodeConst95 * 0.14 ) ) + ( nodeConst96 * 0.16 ) ) + ( nodeConst97 * 0.32 ) ) + ( fract( ( nodeVar32 * 91.0 ) ) * 0.06 ) );
					let nodeConst98 = fract( nodeVarying11 );
					nodeVar47 = ( ( ( ( nodeConst94 * 0.68 ) + ( nodeConst95 * 0.84 ) ) + ( nodeConst96 * 0.82 ) ) + ( nodeConst97 * 0.66 ) );
					nodeVar48 = ( max( ( nodeVar46 - nodeConst98 ), ( nodeConst98 - nodeVar47 ) ) * 2.9 );
					nodeVar49 = ( ( ( ( nodeConst94 * 1.3 ) + ( nodeConst95 * 0.92 ) ) + ( nodeConst96 * 0.12 ) ) + ( nodeConst97 * 0.8 ) );

					if ( nodeConst83 ) {

						nodeVar89 = 3.2;

					} else {

						nodeVar89 = 3.0;

					}

					let nodeConst99 = ( fract( nodeVar77 ) * nodeVar89 );
					nodeVar51 = ( 2.36 + ( fract( ( nodeVar32 * 57.0 ) ) * 0.2 ) );
					nodeVar52 = max( nodeVar48, max( ( nodeVar49 - nodeConst99 ), ( nodeConst99 - nodeVar51 ) ) );
					let nodeConst100 = smoothstep( mix( 0.5, 0.545, nodeConst9 ), mix( 0.6, 0.555, nodeConst9 ), ( ( ( nodeVar3.y * 0.7 ) + ( nodeVar4.y * 0.3 ) ) + ( ( ( ( nodeVar8.x - 0.5 ) * nodeConst9 ) + ( ( ( nodeVar9.x - 0.5 ) * nodeConst10 ) * 0.8 ) ) * 0.16 ) ) );
					limeRepair = ( ( step( 0.62, fract( ( nodeVar43 * 291.0 ) ) ) * nodeConst92 ) * smoothstep( ( nodeConst93 + 0.31 ), -0.08, ( nodeVar52 + ( ( nodeConst100 - 0.5 ) * 0.23 ) ) ) );
					let nodeConst101 = ( fract( ( ( ( nodeConst90.x + ( nodeConst90.y * 2.0 ) ) + 801.0 ) / 4.0 ) ) + 0.01 );

					if ( ( ( nodeConst101 * 4.0 ) > 3.0 ) ) {

						nodeVar90 = vec3<f32>( 0.25, 0.255, 0.275 );

					} else {


						if ( ( ( nodeConst101 * 4.0 ) > 2.0 ) ) {

							nodeVar91 = vec3<f32>( 0.13, 0.3, 0.3 );

						} else {


							if ( ( ( nodeConst101 * 4.0 ) > 1.0 ) ) {

								nodeVar92 = vec3<f32>( 0.3, 0.115, 0.07 );

							} else {

								nodeVar92 = vec3<f32>( 0.66, 0.6, 0.49 );

							}

							nodeVar91 = nodeVar92;

						}

						nodeVar90 = nodeVar91;

					}

					let nodeConst102 = max( fwidth( nodeVarying11 ), 0.004 );
					nodeVar56 = smoothstep( 0.07, 0.17, nodeConst102 );
					let nodeConst103 = mix( ( mix( nodeConst88, nodeConst91, ( ( ( ( fract( ( nodeVar32 * 71.0 ) ) * 0.19 ) + 0.42 ) + ( nodeConst11 * 0.21 ) ) * ( 1.0 - ( limeRepair * 0.68 ) ) ) ) * vec3<f32>( ( ( limeRepair * 0.22 ) + 0.99 ) ) ), ( ( nodeVar90 * vec3<f32>( ( ( fract( ( nodeVar40 * 31.0 ) ) * 0.7 ) + 0.65 ) ) ) * vec3<f32>( ( ( min( nodeConst85, 0.5 ) * 0.9 ) + 0.72 ) ) ), ( nodeVar56 * 0.84 ) );
					let nodeConst104 = ( nodeConst99 / 0.15 );
					let nodeConst105 = fwidth( nodeConst104 );

					if ( ( nodeConst5.x > nodeConst5.z ) ) {

						nodeVar93 = v_positionWorld.z;

					} else {

						nodeVar93 = v_positionWorld.x;

					}

					let nodeConst106 = ( ( nodeVar93 / 0.42 ) + ( tsl_mod_float( floor( nodeConst104 ), 2.0 ) * 0.5 ) );
					let nodeConst107 = fwidth( nodeConst106 );
					let nodeConst108 = floor( ( nodeConst81 * 1.7 ) );
					let nodeConst109 = fn5( u32( ( ( ( ( floor( ( ( nodeConst80 + nodeConst108 ) / 4.0 ) ) * 13.0 ) + ( floor( ( ( nodeConst84 + ( nodeConst81 * 3.0 ) ) / 7.0 ) ) * 71.0 ) ) + ( nodeConst81 * 29.0 ) ) + 1700.0 ) ) );
					nodeVar58 = vec3<f32>( 1.0, 1.0, 1.0 );
					nodeVar59 = vec4<f32>( ( nodeVar49 - nodeConst99 ), nodeVar48, ( nodeConst102 * 2.9 ), nodeConst93 );
					let nodeConst110 = ( 1.0 - nodeVar56 );
					nodeVar60 = vec3<f32>( nodeVar43, nodeConst11, ( ( ( nodeConst110 * nodeConst92 ) * ( 1.0 - nodeConst96 ) ) * smoothstep( -0.23, 0.025, ( nodeVar49 - nodeConst99 ) ) ) );

					if ( ( nodeVar60.z > 0.015 ) ) {

						nodeVar61 = max( nodeVar59.x, 0.0 );
						nodeVar62 = ( ( fract( ( nodeVar60.x * 59.0 ) ) * 0.064 ) + 0.035 );
						nodeVar63 = ( nodeVar62 + nodeVar59.z );
						sillRun = ( ( ( smoothstep( nodeVar63, 0.0, abs( ( ( nodeVar59.y + ( ( ( nodeVar60.y - 0.5 ) * 0.052 ) + ( ( fract( ( nodeVar60.x * 91.0 ) ) - 0.5 ) * 0.12 ) ) ) - 0.048 ) ) ) * ( nodeVar62 / nodeVar63 ) ) * smoothstep( ( ( fract( ( nodeVar60.x * 119.0 ) ) * 1.64 ) + 0.45 ), 0.03, nodeVar61 ) ) * ( ( nodeVar60.y * 0.79 ) + 0.39 ) );
						sillShadow = ( smoothstep( ( nodeVar59.w + 0.37 ), 0.01, nodeVar61 ) * smoothstep( ( nodeVar59.z + 0.17 ), -0.02, nodeVar59.y ) );
						nodeVar58 = ( vec3<f32>( 1.0 ) - min( ( ( ( ( vec3<f32>( 0.37, 0.57, 0.64 ) * vec3<f32>( sillRun ) ) + ( vec3<f32>( 0.46, 0.44, 0.4 ) * vec3<f32>( sillShadow ) ) ) * vec3<f32>( nodeVar60.z ) ) * vec3<f32>( smoothstep( ( - nodeVar59.w ), nodeVar59.w, nodeVar59.x ) ) ), vec3<f32>( 0.79 ) ) );
						

					}

					leakingJoint = ( ( smoothstep( ( ( nodeConst102 * 2.9 ) + 0.32 ), 0.01, ( ( abs( ( fract( ( ( ( ( nodeConst80 + nodeConst82 ) + nodeConst98 ) * 0.5 ) + 0.5 ) ) - 0.5 ) ) * 5.8 ) + ( ( nodeConst11 - 0.5 ) * 0.15 ) ) ) * ( ( nodeConst11 * 0.28 ) + 0.22 ) ) * nodeConst110 );
					let nodeConst111 = ( nodeVar46 + 0.04 );
					let nodeConst112 = ( nodeConst102 + 0.03 );
					let nodeConst113 = ( nodeVar47 - 0.04 );
					let nodeConst114 = ( nodeVar89 - 0.05 );
					let nodeConst115 = ( nodeVar89 + 1.0 );
					let nodeConst116 = ( fract( ( ( ( nodeConst80 + nodeConst108 ) + nodeConst98 ) / 4.0 ) ) * 4.0 );
					let nodeConst117 = mix( ( ( ( ( mix( nodeConst103, mix( vec3<f32>( 0.2, 0.105, 0.075 ), vec3<f32>( 0.24, 0.22, 0.19 ), ( max( mix( ( 1.0 - smoothstep( 0.08, ( nodeConst105 + 0.08 ), abs( ( fract( nodeConst104 ) - 0.5 ) ) ) ), 0.16, smoothstep( 0.25, 0.8, nodeConst105 ) ), mix( ( 1.0 - smoothstep( 0.035, ( nodeConst107 + 0.035 ), abs( ( fract( nodeConst106 ) - 0.5 ) ) ) ), 0.07, smoothstep( 0.25, 0.8, nodeConst107 ) ) ) * ( ( nodeConst10 * 0.6 ) + 0.2 ) ) ), ( ( ( nodeConst100 * ( 1.0 - ( nodeVar56 * 0.8 ) ) ) * ( 1.0 - ( limeRepair * 0.65 ) ) ) * mix( 0.45, 0.8, fract( ( nodeConst109 * 73.0 ) ) ) ) ) * nodeVar58 ) * vec3<f32>( ( ( 1.0 - leakingJoint ) - ( ( smoothstep( 0.39, 0.035, ( nodeVar89 - nodeConst99 ) ) * nodeConst110 ) * 0.24 ) ) ) ) * vec3<f32>( ( 1.0 - ( ( ( ( ( smoothstep( ( nodeConst111 - nodeConst112 ), ( nodeConst111 + nodeConst112 ), nodeConst98 ) * ( 1.0 - smoothstep( ( nodeConst113 - nodeConst112 ), ( nodeConst113 + nodeConst112 ), nodeConst98 ) ) ) * smoothstep( 0.0, 1.1, nodeConst99 ) ) * step( nodeConst99, ( nodeVar49 - 0.08 ) ) ) * nodeConst92 ) * 0.34 ) ) ) ) * vec3<f32>( ( 1.0 - ( max( ( smoothstep( ( -0.1 - nodeConst93 ), ( -0.1 + nodeConst93 ), nodeConst99 ) * ( 1.0 - smoothstep( ( 0.14 - nodeConst93 ), ( 0.14 + nodeConst93 ), nodeConst99 ) ) ), ( smoothstep( ( nodeConst114 - nodeConst93 ), ( nodeConst114 + nodeConst93 ), nodeConst99 ) * ( 1.0 - smoothstep( ( nodeConst115 - nodeConst93 ), ( nodeConst115 + nodeConst93 ), nodeConst99 ) ) ) ) * ( ( nodeVar56 * 0.24 ) + 0.26 ) ) ) ) ), vec3<f32>( 0.1, 0.09, 0.085 ), ( max( ( smoothstep( ( -1.0 - nodeConst102 ), ( -1.0 + nodeConst102 ), nodeConst116 ) * ( 1.0 - smoothstep( ( 0.035 - nodeConst102 ), ( 0.035 + nodeConst102 ), nodeConst116 ) ) ), ( ( smoothstep( ( 2.02 - nodeConst102 ), ( 2.02 + nodeConst102 ), nodeConst116 ) * ( 1.0 - smoothstep( ( 2.05 - nodeConst102 ), ( 2.05 + nodeConst102 ), nodeConst116 ) ) ) * step( 0.5, fract( ( nodeConst109 * 41.0 ) ) ) ) ) * 0.75 ) );
					let nodeConst132 = ( nodeVar46 - 0.028 );
					let nodeConst133 = ( nodeVar47 + 0.028 );
					let nodeConst134 = ( nodeVar49 - 0.09 );
					let nodeConst135 = ( nodeVar51 + 0.07 );
					nodeVar94 = ( ( ( smoothstep( ( nodeVar46 - nodeConst102 ), ( nodeVar46 + nodeConst102 ), nodeConst98 ) * ( 1.0 - smoothstep( ( nodeVar47 - nodeConst102 ), ( nodeVar47 + nodeConst102 ), nodeConst98 ) ) ) * ( smoothstep( ( nodeVar49 - nodeConst93 ), ( nodeVar49 + nodeConst93 ), nodeConst99 ) * ( 1.0 - smoothstep( ( nodeVar51 - nodeConst93 ), ( nodeVar51 + nodeConst93 ), nodeConst99 ) ) ) ) * nodeConst92 );
					nodeVar95 = normalize( ( v_positionWorld - render.cameraPosition ) );
					nodeVar96 = min( abs( dot( nodeVar95, normalWorldGeometry ) ), 1.0 );
					let nodeConst136 = fract( ( nodeVar43 * 401.0 ) );

					if ( ( ( nodeConst136 * 5.0 ) > 4.0 ) ) {

						nodeVar97 = vec3<f32>( 0.72, 0.7, 0.64 );

					} else {


						if ( ( ( nodeConst136 * 5.0 ) > 3.0 ) ) {

							nodeVar98 = vec3<f32>( 0.72, 0.5, 0.12 );

						} else {


							if ( ( ( nodeConst136 * 5.0 ) > 2.0 ) ) {

								nodeVar99 = vec3<f32>( 0.1, 0.22, 0.5 );

							} else {


								if ( ( ( nodeConst136 * 5.0 ) > 1.0 ) ) {

									nodeVar100 = vec3<f32>( 0.08, 0.36, 0.3 );

								} else {

									nodeVar100 = vec3<f32>( 0.62, 0.1, 0.07 );

								}

								nodeVar99 = nodeVar100;

							}

							nodeVar98 = nodeVar99;

						}

						nodeVar97 = nodeVar98;

					}

					let nodeConst137 = ( nodeConst99 / 0.07 );
					let nodeConst138 = fwidth( nodeConst137 );
					let nodeConst139 = ( step( 0.64, fract( ( nodeVar43 * 211.0 ) ) ) * step( mix( nodeVar49, nodeVar51, ( ( fract( ( nodeVar43 * 311.0 ) ) * 0.7 ) + 0.1 ) ), nodeConst99 ) );
					nodeVar101 = ( ( nodeConst98 - nodeVar46 ) / ( nodeVar47 - nodeVar46 ) );
					let nodeConst140 = max( ( max( ( smoothstep( ( 0.32 - nodeConst102 ), ( 0.32 + nodeConst102 ), nodeVar101 ) * ( 1.0 - smoothstep( ( 0.35 - nodeConst102 ), ( 0.35 + nodeConst102 ), nodeVar101 ) ) ), ( smoothstep( ( 0.65 - nodeConst102 ), ( 0.65 + nodeConst102 ), nodeVar101 ) * ( 1.0 - smoothstep( ( 0.68 - nodeConst102 ), ( 0.68 + nodeConst102 ), nodeVar101 ) ) ) ) * nodeConst95 ), ( max( ( smoothstep( ( 0.485 - nodeConst102 ), ( 0.485 + nodeConst102 ), nodeVar101 ) * ( 1.0 - smoothstep( ( 0.515 - nodeConst102 ), ( 0.515 + nodeConst102 ), nodeVar101 ) ) ), ( smoothstep( ( 1.86 - nodeConst93 ), ( 1.86 + nodeConst93 ), nodeConst99 ) * ( 1.0 - smoothstep( ( 1.92 - nodeConst93 ), ( 1.92 + nodeConst93 ), nodeConst99 ) ) ) ) * max( nodeConst97, nodeConst96 ) ) );
					let nodeConst141 = ( nodeVar101 * 7.0 );
					let nodeConst142 = fwidth( nodeConst141 );
					let nodeConst143 = ( nodeConst99 / 0.5 );
					let nodeConst144 = fwidth( nodeConst143 );
					let nodeConst145 = ( max( mix( ( 1.0 - smoothstep( 0.1, ( nodeConst142 + 0.1 ), abs( ( fract( nodeConst141 ) - 0.5 ) ) ) ), 0.2, smoothstep( 0.25, 0.8, nodeConst142 ) ), mix( ( 1.0 - smoothstep( 0.05, ( nodeConst144 + 0.05 ), abs( ( fract( nodeConst143 ) - 0.5 ) ) ) ), 0.1, smoothstep( 0.25, 0.8, nodeConst144 ) ) ) * nodeConst94 );
					let nodeConst146 = ( nodeVar51 - 0.16 );
					let nodeConst147 = ( nodeVar51 + 0.1 );
					nodeVar102 = max( ( nodeConst102 * 2.9 ), nodeConst93 );
					nodeVar103 = vec2<f32>( ( ( nodeConst98 - ( ( nodeVar46 + nodeVar47 ) * 0.5 ) ) * 2.9 ), nodeConst99 );
					let nodeConst148 = dpdx( v_positionWorld );
					let nodeConst149 = - dpdy( v_positionWorld );
					let nodeConst150 = ( ( nodeConst148 * vec3<f32>( nodeConst149.y ) ) - ( nodeConst149 * vec3<f32>( nodeConst148.y ) ) );
					let nodeConst151 = ( nodeConst80 + nodeConst98 );
					nodeVar104 = ( vec2<f32>( ( ( dot( nodeVar95, nodeConst150 ) * sign( ( ( dpdx( nodeConst151 ) * nodeConst149.y ) - ( - dpdy( nodeConst151 ) * nodeConst148.y ) ) ) ) / max( length( nodeConst150 ), 1e-8 ) ), nodeVar95.y ) / vec2<f32>( max( nodeVar96, 0.09 ) ) );
					let nodeConst152 = ( nodeVar103 + ( nodeVar104 * vec2<f32>( 0.21 ) ) );
					nodeVar105 = smoothstep( 0.34, 0.085, nodeVar102 );
					nodeVar106 = mix( 1.0, smoothstep( nodeVar102, ( - nodeVar102 ), max( ( abs( nodeConst152.x ) - ( ( nodeVar47 - nodeVar46 ) * 1.45 ) ), max( ( nodeVar49 - nodeConst152.y ), ( nodeConst152.y - nodeVar51 ) ) ) ), nodeVar105 );
					let nodeConst153 = fract( ( nodeVar32 * 61.0 ) );

					if ( ( ( nodeConst153 * 5.0 ) > 4.0 ) ) {

						nodeVar107 = vec3<f32>( 0.72, 0.7, 0.64 );

					} else {


						if ( ( ( nodeConst153 * 5.0 ) > 3.0 ) ) {

							nodeVar108 = vec3<f32>( 0.72, 0.5, 0.12 );

						} else {


							if ( ( ( nodeConst153 * 5.0 ) > 2.0 ) ) {

								nodeVar109 = vec3<f32>( 0.1, 0.22, 0.5 );

							} else {


								if ( ( ( nodeConst153 * 5.0 ) > 1.0 ) ) {

									nodeVar110 = vec3<f32>( 0.08, 0.36, 0.3 );

								} else {

									nodeVar110 = vec3<f32>( 0.62, 0.1, 0.07 );

								}

								nodeVar109 = nodeVar110;

							}

							nodeVar108 = nodeVar109;

						}

						nodeVar107 = nodeVar108;

					}

					let nodeConst154 = mix( nodeVar107, nodeConst91, ( ( nodeConst11 * 0.24 ) + 0.13 ) );
					let nodeConst155 = ( nodeConst99 / 0.11 );
					let nodeConst156 = fwidth( nodeConst155 );
					let nodeConst157 = ( nodeVar46 - 0.17 );
					let nodeConst158 = ( nodeVar46 - 0.02 );
					let nodeConst159 = ( nodeVar47 + 0.02 );
					let nodeConst160 = ( nodeVar47 + 0.17 );
					let nodeConst161 = ( nodeVar49 - 0.03 );
					let nodeConst162 = ( nodeVar51 + 0.03 );
					let nodeConst163 = ( smoothstep( ( 0.06 - nodeConst102 ), ( 0.06 + nodeConst102 ), nodeConst98 ) * ( 1.0 - smoothstep( ( 0.94 - nodeConst102 ), ( 0.94 + nodeConst102 ), nodeConst98 ) ) );
					let nodeConst164 = ( nodeConst96 * nodeConst92 );
					let nodeConst165 = step( 0.45, fract( ( nodeVar32 * 83.0 ) ) );
					let nodeConst166 = ( ( nodeConst163 * ( smoothstep( ( 0.14 - nodeConst93 ), ( 0.14 + nodeConst93 ), nodeConst99 ) * ( 1.0 - smoothstep( ( 1.06 - nodeConst93 ), ( 1.06 + nodeConst93 ), nodeConst99 ) ) ) ) * nodeConst164 );
					let nodeConst167 = ( nodeConst98 * 26.0 );
					let nodeConst168 = fwidth( nodeConst167 );
					let nodeConst169 = max( max( mix( ( 1.0 - smoothstep( 0.12, ( nodeConst168 + 0.12 ), abs( ( fract( nodeConst167 ) - 0.5 ) ) ) ), 0.24, smoothstep( 0.25, 0.8, nodeConst168 ) ), ( smoothstep( ( 0.98 - nodeConst93 ), ( 0.98 + nodeConst93 ), nodeConst99 ) * ( 1.0 - smoothstep( ( 1.06 - nodeConst93 ), ( 1.06 + nodeConst93 ), nodeConst99 ) ) ) ), nodeConst165 );
					let nodeConst170 = fract( ( ( nodeVar43 * 77.0 ) + ( floor( ( nodeConst98 * 6.0 ) ) * 0.37 ) ) );
					let nodeConst171 = fract( ( nodeConst170 * 29.0 ) );

					if ( ( ( nodeConst171 * 5.0 ) > 4.0 ) ) {

						nodeVar111 = vec3<f32>( 0.72, 0.7, 0.64 );

					} else {


						if ( ( ( nodeConst171 * 5.0 ) > 3.0 ) ) {

							nodeVar112 = vec3<f32>( 0.72, 0.5, 0.12 );

						} else {


							if ( ( ( nodeConst171 * 5.0 ) > 2.0 ) ) {

								nodeVar113 = vec3<f32>( 0.1, 0.22, 0.5 );

							} else {


								if ( ( ( nodeConst171 * 5.0 ) > 1.0 ) ) {

									nodeVar114 = vec3<f32>( 0.08, 0.36, 0.3 );

								} else {

									nodeVar114 = vec3<f32>( 0.62, 0.1, 0.07 );

								}

								nodeVar113 = nodeVar114;

							}

							nodeVar112 = nodeVar113;

						}

						nodeVar111 = nodeVar112;

					}

					let nodeConst172 = ( nodeConst102 * 6.0 );
					let nodeConst173 = fract( ( nodeConst98 * 6.0 ) );
					let nodeConst174 = ( 1.02 - ( nodeConst170 * 0.6 ) );
					let nodeConst175 = ( ( ( ( ( ( smoothstep( ( 0.1 - nodeConst172 ), ( 0.1 + nodeConst172 ), nodeConst173 ) * ( 1.0 - smoothstep( ( 0.9 - nodeConst172 ), ( 0.9 + nodeConst172 ), nodeConst173 ) ) ) * ( smoothstep( ( nodeConst174 - nodeConst93 ), ( nodeConst174 + nodeConst93 ), nodeConst99 ) * ( 1.0 - smoothstep( ( 1.12 - nodeConst93 ), ( 1.12 + nodeConst93 ), nodeConst99 ) ) ) ) * step( 0.45, fract( ( nodeConst170 * 13.0 ) ) ) ) * step( 0.5, fract( ( nodeVar43 * 173.0 ) ) ) ) * nodeConst163 ) * nodeConst164 );
					let nodeConst176 = ( nodeConst102 + 0.01 );
					let nodeConst177 = ( ( step( 0.74, fract( ( nodeVar43 * 229.0 ) ) ) * ( nodeConst94 + nodeConst95 ) ) * nodeConst92 );
					let nodeConst178 = ( nodeConst99 / 0.09 );
					let nodeConst179 = fwidth( nodeConst178 );
					let nodeConst180 = ( nodeConst98 * 18.0 );
					let nodeConst181 = fwidth( nodeConst180 );
					let nodeConst182 = ( nodeVar46 - 0.06 );
					let nodeConst183 = ( nodeVar47 + 0.06 );
					let nodeConst184 = ( nodeVar51 + 0.06 );
					let nodeConst185 = ( nodeVar51 + 0.24 );
					let nodeConst186 = mix( mix( ( mix( mix( mix( ( mix( mix( mix( nodeConst117, mix( vec3<f32>( 0.3, 0.29, 0.27 ), ( nodeConst103 * vec3<f32>( 1.25 ) ), fract( ( nodeVar32 * 29.0 ) ) ), ( ( ( ( smoothstep( ( nodeConst132 - nodeConst102 ), ( nodeConst132 + nodeConst102 ), nodeConst98 ) * ( 1.0 - smoothstep( ( nodeConst133 - nodeConst102 ), ( nodeConst133 + nodeConst102 ), nodeConst98 ) ) ) * ( smoothstep( ( nodeConst134 - nodeConst93 ), ( nodeConst134 + nodeConst93 ), nodeConst99 ) * ( 1.0 - smoothstep( ( nodeConst135 - nodeConst93 ), ( nodeConst135 + nodeConst93 ), nodeConst99 ) ) ) ) * nodeConst92 ) * ( 1.0 - nodeVar94 ) ) ), mix( ( nodeConst103 * vec3<f32>( ( ( smoothstep( ( nodeVar49 + 0.3 ), nodeVar49, nodeConst99 ) * 0.45 ) + 0.155 ) ) ), ( mix( mix( ( ( mix( vec3<f32>( 0.022, 0.028, 0.036 ), vec3<f32>( 0.1, 0.125, 0.15 ), ( smoothstep( nodeVar49, nodeVar51, nodeConst99 ) * fract( ( nodeVar43 * 97.0 ) ) ) ) * vec3<f32>( 0.52 ) ) + ( ( vec3<f32>( 0.61, 0.74, 0.94 ) * vec3<f32>( ( ( ( smoothstep( -0.14, 0.33, nodeVar95.y ) * 0.061 ) + 0.015 ) + ( pow( ( 1.0 - nodeVar96 ), 4.0 ) * 0.18 ) ) ) ) * vec3<f32>( ( ( fract( ( nodeVar43 * 61.0 ) ) * 0.56 ) + 0.72 ) ) ) ), ( ( ( nodeVar97 * vec3<f32>( 0.55 ) ) + vec3<f32>( 0.12 ) ) * vec3<f32>( ( 1.0 - ( ( mix( ( 1.0 - smoothstep( 0.17, ( nodeConst138 + 0.17 ), abs( ( fract( nodeConst137 ) - 0.5 ) ) ) ), 0.34, smoothstep( 0.25, 0.8, nodeConst138 ) ) * nodeConst10 ) * 0.45 ) ) ) ), ( nodeConst139 * nodeConst110 ) ), vec3<f32>( 0.115, 0.108, 0.096 ), max( nodeConst140, ( nodeConst145 * 0.8 ) ) ) * vec3<f32>( ( 1.0 - ( max( ( smoothstep( ( nodeConst146 - nodeConst93 ), ( nodeConst146 + nodeConst93 ), nodeConst99 ) * ( 1.0 - smoothstep( ( nodeConst147 - nodeConst93 ), ( nodeConst147 + nodeConst93 ), nodeConst99 ) ) ), ( smoothstep( ( -0.1 - nodeConst102 ), ( -0.1 + nodeConst102 ), nodeVar101 ) * ( 1.0 - smoothstep( ( 0.06 - nodeConst102 ), ( 0.06 + nodeConst102 ), nodeVar101 ) ) ) ) * 0.53 ) ) ) ), nodeVar106 ), nodeVar94 ), ( ( ( nodeConst154 * vec3<f32>( ( ( nodeConst87 * 0.5 ) + 0.5 ) ) ) * vec3<f32>( ( 1.0 - ( mix( ( 1.0 - smoothstep( 0.15, ( nodeConst156 + 0.15 ), abs( ( fract( nodeConst155 ) - 0.5 ) ) ) ), 0.3, smoothstep( 0.25, 0.8, nodeConst156 ) ) * 0.4 ) ) ) ) * vec3<f32>( ( 1.0 - ( nodeConst11 * 0.3 ) ) ) ), ( ( ( ( max( ( smoothstep( ( nodeConst157 - nodeConst102 ), ( nodeConst157 + nodeConst102 ), nodeConst98 ) * ( 1.0 - smoothstep( ( nodeConst158 - nodeConst102 ), ( nodeConst158 + nodeConst102 ), nodeConst98 ) ) ), ( smoothstep( ( nodeConst159 - nodeConst102 ), ( nodeConst159 + nodeConst102 ), nodeConst98 ) * ( 1.0 - smoothstep( ( nodeConst160 - nodeConst102 ), ( nodeConst160 + nodeConst102 ), nodeConst98 ) ) ) ) * ( smoothstep( ( nodeConst161 - nodeConst93 ), ( nodeConst161 + nodeConst93 ), nodeConst99 ) * ( 1.0 - smoothstep( ( nodeConst162 - nodeConst93 ), ( nodeConst162 + nodeConst93 ), nodeConst99 ) ) ) ) * nodeConst97 ) * nodeConst92 ) * ( 1.0 - ( nodeVar56 * 0.8 ) ) ) ) * vec3<f32>( ( 1.0 - ( ( ( ( nodeConst163 * ( smoothstep( ( 1.06 - nodeConst93 ), ( 1.06 + nodeConst93 ), nodeConst99 ) * ( 1.0 - smoothstep( ( 2.75 - nodeConst93 ), ( 2.75 + nodeConst93 ), nodeConst99 ) ) ) ) * nodeConst164 ) * ( 1.0 - nodeVar94 ) ) * 0.38 ) ) ) ), mix( vec3<f32>( 0.07, 0.075, 0.075 ), ( mix( ( nodeConst103 * vec3<f32>( 1.2 ) ), nodeConst154, step( 0.5, fract( ( nodeVar32 * 89.0 ) ) ) ) * vec3<f32>( ( 1.0 - ( nodeConst11 * 0.35 ) ) ) ), nodeConst165 ), ( ( nodeConst166 * nodeConst169 ) * ( 1.0 - ( nodeVar56 * 0.6 ) ) ) ), vec3<f32>( 0.33, 0.32, 0.3 ), ( ( nodeConst163 * ( smoothstep( ( -0.02 - nodeConst93 ), ( -0.02 + nodeConst93 ), nodeConst99 ) * ( 1.0 - smoothstep( ( 0.16 - nodeConst93 ), ( 0.16 + nodeConst93 ), nodeConst99 ) ) ) ) * nodeConst164 ) ), ( ( nodeVar111 * vec3<f32>( 1.15 ) ) + vec3<f32>( 0.08 ) ), ( nodeConst175 * nodeConst110 ) ) * vec3<f32>( ( 1.0 - ( ( ( ( smoothstep( ( 0.6 - nodeConst176 ), ( 0.6 + nodeConst176 ), nodeConst98 ) * ( 1.0 - smoothstep( ( 0.64 - nodeConst176 ), ( 0.64 + nodeConst176 ), nodeConst98 ) ) ) * ( smoothstep( ( -1.0 - nodeConst93 ), ( -1.0 + nodeConst93 ), nodeConst99 ) * ( 1.0 - smoothstep( ( 0.3 - nodeConst93 ), ( 0.3 + nodeConst93 ), nodeConst99 ) ) ) ) * nodeConst177 ) * 0.4 ) ) ) ), ( ( vec3<f32>( 0.46, 0.46, 0.43 ) * vec3<f32>( ( 1.0 - ( ( mix( ( 1.0 - smoothstep( 0.2, ( nodeConst179 + 0.2 ), abs( ( fract( nodeConst178 ) - 0.5 ) ) ) ), 0.4, smoothstep( 0.25, 0.8, nodeConst179 ) ) * ( smoothstep( ( 0.54 - nodeConst102 ), ( 0.54 + nodeConst102 ), nodeConst98 ) * ( 1.0 - smoothstep( ( 0.68 - nodeConst102 ), ( 0.68 + nodeConst102 ), nodeConst98 ) ) ) ) * 0.6 ) ) ) ) * vec3<f32>( ( 1.0 - ( nodeConst11 * 0.4 ) ) ) ), ( ( ( smoothstep( ( 0.52 - nodeConst102 ), ( 0.52 + nodeConst102 ), nodeConst98 ) * ( 1.0 - smoothstep( ( 0.8 - nodeConst102 ), ( 0.8 + nodeConst102 ), nodeConst98 ) ) ) * ( smoothstep( ( 0.3 - nodeConst93 ), ( 0.3 + nodeConst93 ), nodeConst99 ) * ( 1.0 - smoothstep( ( 0.76 - nodeConst93 ), ( 0.76 + nodeConst93 ), nodeConst99 ) ) ) ) * nodeConst177 ) ), ( mix( vec3<f32>( 0.3, 0.33, 0.32 ), ( nodeConst154 * vec3<f32>( 0.8 ) ), step( 0.5, fract( ( nodeVar32 * 103.0 ) ) ) ) * vec3<f32>( ( 1.0 - ( mix( ( 1.0 - smoothstep( 0.15, ( nodeConst181 + 0.15 ), abs( ( fract( nodeConst180 ) - 0.5 ) ) ) ), 0.3, smoothstep( 0.25, 0.8, nodeConst181 ) ) * 0.3 ) ) ) ), ( ( ( ( ( ( smoothstep( ( nodeConst182 - nodeConst102 ), ( nodeConst182 + nodeConst102 ), nodeConst98 ) * ( 1.0 - smoothstep( ( nodeConst183 - nodeConst102 ), ( nodeConst183 + nodeConst102 ), nodeConst98 ) ) ) * ( smoothstep( ( nodeConst184 - nodeConst93 ), ( nodeConst184 + nodeConst93 ), nodeConst99 ) * ( 1.0 - smoothstep( ( nodeConst185 - nodeConst93 ), ( nodeConst185 + nodeConst93 ), nodeConst99 ) ) ) ) * step( 0.62, fract( ( nodeVar32 * 101.0 ) ) ) ) * ( 1.0 - nodeConst96 ) ) * nodeConst92 ) * ( 1.0 - ( nodeVar56 * 0.8 ) ) ) );
					let nodeConst118 = ( max( fwidth( nodeVar93 ), 0.02 ) * 0.5 );
					let nodeConst119 = ( nodeVar93 / 26.0 );
					nodeVar64 = ( ( fract( ( nodeConst119 + ( cos( ( nodeConst119 * 2.3 ) ) * 0.16 ) ) ) - 0.5 ) * 26.0 );
					let nodeConst120 = ( smoothstep( ( 12.2 - nodeConst118 ), ( 12.2 + nodeConst118 ), abs( nodeVar64 ) ) * nodeVar56 );
					let nodeConst187 = min( mix( nodeConst186, ( nodeConst186 * vec3<f32>( 0.09 ) ), nodeConst120 ), vec3<f32>( 0.9 ) );
					nodeVar6 = textureSample( nodeUniform0, nodeUniform0_sampler, vec2<f32>( ( ( nodeVar93 * 0.053 ) + ( nodeVar4.y * 0.012 ) ), ( v_positionWorld.y * 0.011 ) ) );

					if ( nodeConst6 ) {

						nodeVar115 = 0.0;

					} else {

						nodeVar115 = 1.0;

					}

					let nodeConst8 = ( ( smoothstep( 0.5, 0.85, nodeVar6.z ) * smoothstep( 0.42, 0.62, mix( nodeVar3.y, nodeVar4.x, 0.45 ) ) ) * nodeVar115 );
					let nodeConst62 = ( mix( 1.0, ( ( nodeVar8.w * 0.34 ) + 0.8 ), nodeConst9 ) * mix( 1.0, ( ( ( nodeVar9.w * 0.3 ) + ( nodeVar9.x * 0.36 ) ) + 0.68 ), nodeConst10 ) );
					nodeVar67 = mix( ( ( ( ( nodeConst187 * mix( vec3<f32>( 1.06, 1.05, 1.03 ), vec3<f32>( 0.6, 0.6, 0.56 ), nodeConst11 ) ) * vec3<f32>( ( 1.0 - ( nodeConst8 * 0.42 ) ) ) ) * vec3<f32>( ( ( nodeVar4.w * 0.16 ) + 0.92 ) ) ) * vec3<f32>( nodeConst62 ) ), ( nodeConst187 * vec3<f32>( 0.84 ) ), ( nodeVar56 * 0.75 ) );

				}

				nodeVar66 = nodeVar67;

			} else {


				if ( ( nodeConst3 > 15.5 ) ) {

					let nodeConst188 = ( nodeConst3 == 24.0 );

					if ( ( ( nodeConst188 || ( nodeConst3 == 29.0 ) ) || ( nodeConst3 == 30.0 ) ) ) {


						if ( nodeConst188 ) {

							let nodeConst79 = ( nodeVarying10 * vec4<f32>( 255.0 ) );
							nodeVar119 = vec4<f32>( ( nodeUniform5.value[ i32( floor( ( nodeConst79.y + 0.5 ) ) ) ].xyz * vec3<f32>( 0.45 ) ), 0.0 );
							normalWorldGeometry = normalize( v_normalWorldGeometry );
							let nodeConst5 = abs( normalWorldGeometry );
							let nodeConst6 = ( nodeConst5.y > 0.6 );
							let nodeConst189 = floor( ( nodeConst79.w / 4.0 ) );

							if ( ( ( ( ( nodeConst3 == 24.0 ) && ( ! nodeConst6 ) ) && ( nodeConst189 > 0.5 ) ) && ( nodeConst189 < 31.5 ) ) ) {

								nodeVar120 = 1.0;

							} else {

								nodeVar120 = 0.0;

							}

							let nodeConst190 = floor( ( nodeConst79.z / 4.0 ) );
							let nodeConst191 = ( ( ( nodeConst79.z - ( nodeConst190 * 4.0 ) ) - 1.0 ) * 0.5 );
							let nodeConst192 = ( nodeConst189 > 31.5 );

							if ( nodeConst192 ) {

								nodeVar121 = 32.0;

							} else {

								nodeVar121 = 0.0;

							}

							let nodeConst193 = max( ( ( nodeConst189 - nodeVar121 ) / 6.0 ), 1.0 );
							let nodeConst194 = ( nodeConst193 * 3.4 );
							let nodeConst195 = max( floor( ( ( nodeConst194 / 2.7 ) + 0.5 ) ), 1.0 );
							let nodeConst196 = ( clamp( nodeConst191, 0.0, 0.9999 ) * nodeConst195 );
							let nodeConst197 = ( nodeConst194 / nodeConst195 );
							let nodeConst198 = ( fract( nodeConst196 ) * nodeConst197 );
							let nodeConst199 = ( ( ( nodeConst79.w - ( nodeConst189 * 4.0 ) ) - 1.0 ) * 0.5 );
							let nodeConst200 = ( nodeConst199 * 3.4 );

							if ( ( ( nodeVar120 * ( ( step( 0.11, nodeConst198 ) * step( nodeConst198, ( nodeConst197 - 0.11 ) ) ) * step( nodeConst200, 2.85 ) ) ) > 0.5 ) ) {

								let nodeConst201 = ( ( ( nodeConst190 * 11.0 ) + ( floor( nodeConst196 ) * 3.0 ) ) + tsl_mod_float( nodeConst190, 7.0 ) );

								if ( ( fn5( u32( ( nodeConst201 + 4.0 ) ) ) > 0.25 ) ) {

									let nodeConst202 = fn5( u32( ( nodeConst201 + 9.0 ) ) );

									if ( ( nodeConst202 < 0.3 ) ) {

										nodeVar122 = vec3<f32>( 0.13, 0.17, 0.145 );

									} else {


										if ( ( nodeConst202 < 0.5 ) ) {

											nodeVar123 = vec3<f32>( 0.22, 0.1, 0.065 );

										} else {


											if ( ( nodeConst202 < 0.72 ) ) {

												nodeVar124 = vec3<f32>( 0.12, 0.15, 0.185 );

											} else {

												nodeVar124 = vec3<f32>( 0.25, 0.245, 0.225 );

											}

											nodeVar123 = nodeVar124;

										}

										nodeVar122 = nodeVar123;

									}


									if ( nodeConst6 ) {

										nodeVar125 = v_positionWorld.xz;

									} else {


										if ( ( nodeConst5.x > nodeConst5.z ) ) {

											nodeVar126 = v_positionWorld.z;

										} else {

											nodeVar126 = v_positionWorld.x;

										}

										nodeVar125 = vec2<f32>( nodeVar126, v_positionWorld.y );

									}

									let nodeConst7 = vec2<f32>( ( ( nodeVar125.x * 0.81 ) - ( nodeVar125.y * 0.59 ) ), ( ( nodeVar125.x * 0.59 ) + ( nodeVar125.y * 0.81 ) ) );
									nodeVar4 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 0.13 ) ) + vec2<f32>( 0.31, 0.17 ) ) );
									nodeVar3 = textureSample( nodeUniform0, nodeUniform0_sampler, ( nodeConst7 * vec2<f32>( 0.021 ) ) );
									let nodeConst203 = ( ( nodeVar4.x * 0.6 ) + ( nodeVar3.y * 0.4 ) );
									let nodeConst204 = smoothstep( 0.35, 0.75, ( ( nodeConst203 * 0.75 ) + ( smoothstep( 0.9, 0.05, nodeConst200 ) * 0.45 ) ) );

									if ( nodeConst188 ) {

										let nodeConst205 = ( ( ( nodeConst198 - ( nodeConst197 * 0.5 ) ) / 0.5 ) + 1.0 );
										let nodeConst206 = floor( ( fn5( u32( ( ( ( nodeConst201 * 5.0 ) + ( floor( nodeConst205 ) * 3.0 ) ) + 200.0 ) ) ) * 7.99 ) );
										let nodeConst207 = ( ( ( nodeConst200 - 1.55 ) / 0.5 ) + 0.5 );
										nodeVar127 = vec2<f32>( ( ( tsl_mod_float( nodeConst206, 4.0 ) + fract( nodeConst205 ) ) / 4.0 ), ( 1.0 - ( ( ( floor( ( nodeConst206 / 4.0 ) ) + 8.0 ) + ( 1.0 - nodeConst207 ) ) / 10.0 ) ) );

									} else {


										if ( ( nodeConst193 < 1.45 ) ) {

											nodeVar128 = 1.0;

										} else {


											if ( ( nodeConst193 < 2.4 ) ) {

												nodeVar129 = 2.0;

											} else {

												nodeVar129 = 4.0;

											}

											nodeVar128 = nodeVar129;

										}


										if ( nodeConst192 ) {

											nodeVar130 = ( 1.0 - nodeConst199 );

										} else {

											nodeVar130 = nodeConst191;

										}

										let nodeConst208 = ( clamp( nodeVar130, 0.0, 0.999 ) * nodeVar128 );
										let nodeConst209 = floor( nodeConst208 );

										if ( nodeConst192 ) {

											let nodeConst210 = ( nodeConst193 / nodeVar128 );
											let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
											nodeVar131 = ( ( ( nodeConst191 - 0.5 ) / nodeConst211 ) + 0.5 );

										} else {

											let nodeConst210 = ( nodeConst193 / nodeVar128 );
											let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
											let nodeConst212 = ( ( ( ( fract( nodeConst208 ) - 0.5 ) * nodeConst210 ) / nodeConst211 ) + 0.5 );
											nodeVar131 = nodeConst212;

										}


										if ( nodeConst192 ) {

											let nodeConst210 = ( nodeConst193 / nodeVar128 );
											let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
											let nodeConst212 = ( ( ( ( fract( nodeConst208 ) - 0.5 ) * nodeConst210 ) / nodeConst211 ) + 0.5 );
											nodeVar132 = ( 1.0 - nodeConst212 );

										} else {

											let nodeConst210 = ( nodeConst193 / nodeVar128 );
											let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
											nodeVar132 = ( ( ( nodeConst199 - 0.5 ) / nodeConst211 ) + 0.5 );

										}

										nodeVar127 = vec2<f32>( ( ( ( ( 4.0 - nodeVar128 ) + nodeConst209 ) + nodeVar131 ) / 4.0 ), ( 1.0 - ( ( tsl_mod_float( nodeConst190, 8.0 ) + ( 1.0 - nodeVar132 ) ) / 10.0 ) ) );

									}

									nodeVar133 = textureSample( nodeUniform6, nodeUniform6_sampler, nodeVar127 );

									if ( nodeConst188 ) {

										let nodeConst205 = ( ( ( nodeConst198 - ( nodeConst197 * 0.5 ) ) / 0.5 ) + 1.0 );
										let nodeConst207 = ( ( ( nodeConst200 - 1.55 ) / 0.5 ) + 0.5 );
										nodeVar134 = ( ( ( ( step( 0.0, nodeConst205 ) * step( nodeConst205, 1.999 ) ) * step( abs( ( fract( nodeConst205 ) - 0.5 ) ), 0.44 ) ) * step( 0.0, nodeConst207 ) ) * step( nodeConst207, 1.0 ) );

									} else {


										if ( nodeConst192 ) {


											if ( ( nodeConst193 < 1.45 ) ) {

												nodeVar136 = 1.0;

											} else {


												if ( ( nodeConst193 < 2.4 ) ) {

													nodeVar137 = 2.0;

												} else {

													nodeVar137 = 4.0;

												}

												nodeVar136 = nodeVar137;

											}

											let nodeConst210 = ( nodeConst193 / nodeVar136 );
											let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
											nodeVar135 = ( ( ( nodeConst191 - 0.5 ) / nodeConst211 ) + 0.5 );

										} else {


											if ( nodeConst192 ) {

												nodeVar138 = ( 1.0 - nodeConst199 );

											} else {

												nodeVar138 = nodeConst191;

											}


											if ( ( nodeConst193 < 1.45 ) ) {

												nodeVar139 = 1.0;

											} else {


												if ( ( nodeConst193 < 2.4 ) ) {

													nodeVar140 = 2.0;

												} else {

													nodeVar140 = 4.0;

												}

												nodeVar139 = nodeVar140;

											}

											let nodeConst208 = ( clamp( nodeVar138, 0.0, 0.999 ) * nodeVar139 );
											let nodeConst210 = ( nodeConst193 / nodeVar139 );
											let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
											let nodeConst212 = ( ( ( ( fract( nodeConst208 ) - 0.5 ) * nodeConst210 ) / nodeConst211 ) + 0.5 );
											nodeVar135 = nodeConst212;

										}


										if ( nodeConst192 ) {


											if ( nodeConst192 ) {

												nodeVar142 = ( 1.0 - nodeConst199 );

											} else {

												nodeVar142 = nodeConst191;

											}


											if ( ( nodeConst193 < 1.45 ) ) {

												nodeVar143 = 1.0;

											} else {


												if ( ( nodeConst193 < 2.4 ) ) {

													nodeVar144 = 2.0;

												} else {

													nodeVar144 = 4.0;

												}

												nodeVar143 = nodeVar144;

											}

											let nodeConst208 = ( clamp( nodeVar142, 0.0, 0.999 ) * nodeVar143 );
											let nodeConst210 = ( nodeConst193 / nodeVar143 );
											let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
											let nodeConst212 = ( ( ( ( fract( nodeConst208 ) - 0.5 ) * nodeConst210 ) / nodeConst211 ) + 0.5 );
											nodeVar141 = ( 1.0 - nodeConst212 );

										} else {


											if ( ( nodeConst193 < 1.45 ) ) {

												nodeVar145 = 1.0;

											} else {


												if ( ( nodeConst193 < 2.4 ) ) {

													nodeVar146 = 2.0;

												} else {

													nodeVar146 = 4.0;

												}

												nodeVar145 = nodeVar146;

											}

											let nodeConst210 = ( nodeConst193 / nodeVar145 );
											let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
											nodeVar141 = ( ( ( nodeConst199 - 0.5 ) / nodeConst211 ) + 0.5 );

										}

										nodeVar134 = ( ( ( ( step( 0.0, nodeVar135 ) * step( nodeVar135, 1.0 ) ) * step( 0.0, nodeVar141 ) ) * step( nodeVar141, 1.0 ) ) * step( 0.5, nodeConst189 ) );

									}

									let nodeConst213 = ( nodeVar133.x * nodeVar134 );
									let nodeConst214 = fract( ( nodeConst200 / 0.115 ) );

									if ( ( nodeConst5.x > nodeConst5.z ) ) {

										nodeVar147 = v_positionWorld.z;

									} else {

										nodeVar147 = v_positionWorld.x;

									}

									let nodeConst215 = smoothstep( 0.09, 0.025, max( fwidth( nodeVar147 ), fwidth( v_positionWorld.y ) ) );
									nodeVar8 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 0.37 ) ) + vec2<f32>( 0.53, 0.29 ) ) );
									let nodeConst9 = smoothstep( 45.0, 6.0, length( ( v_positionWorld - render.cameraPosition ) ) );
									nodeVar9 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 1.9 ) ) + vec2<f32>( 0.17, 0.71 ) ) );
									let nodeConst10 = smoothstep( 18.0, 4.0, length( ( v_positionWorld - render.cameraPosition ) ) );
									let nodeConst11 = smoothstep( 0.4, 0.68, ( ( ( nodeVar3.x * 0.6 ) + ( nodeVar4.x * 0.4 ) ) + ( ( ( ( nodeVar8.y - 0.5 ) * nodeConst9 ) + ( ( nodeVar9.x - 0.5 ) * nodeConst10 ) ) * 0.2 ) ) );
									nodeVar119 = vec4<f32>( ( mix( ( mix( mix( nodeVar122, mix( vec3<f32>( 0.15, 0.06, 0.028 ), vec3<f32>( 0.24, 0.11, 0.045 ), nodeConst203 ), ( nodeConst204 * 0.85 ) ), vec3<f32>( 0.42, 0.39, 0.31 ), ( ( nodeConst213 * 0.75 ) * ( 1.0 - ( nodeConst204 * 0.8 ) ) ) ) * vec3<f32>( mix( 0.86, mix( 0.55, 1.12, ( smoothstep( 0.05, 0.5, nodeConst214 ) * smoothstep( 1.0, 0.8, nodeConst214 ) ) ), nodeConst215 ) ) ), vec3<f32>( 0.05, 0.048, 0.045 ), step( nodeConst200, 0.13 ) ) * vec3<f32>( ( 1.0 - ( nodeConst11 * 0.45 ) ) ) ), 0.0 );
									

								} else {

									let nodeConst216 = ( fn5( u32( ( nodeConst201 + 12.0 ) ) ) + 2.1 );
									let nodeConst217 = normalize( ( v_positionWorld - render.cameraPosition ) );
									let nodeConst218 = max( ( - dot( nodeConst217, normalWorldGeometry ) ), 0.06 );
									let nodeConst219 = ( nodeConst216 / nodeConst218 );
									let nodeConst220 = dot( nodeConst217, vec3<f32>( normalWorldGeometry.z, 0.0, ( - normalWorldGeometry.x ) ) );

									if ( ( nodeConst220 > 0.0 ) ) {

										nodeVar149 = ( ( nodeConst197 - 0.11 ) - nodeConst198 );

									} else {

										nodeVar149 = ( nodeConst198 - 0.11 );

									}

									let nodeConst221 = ( nodeVar149 / max( abs( nodeConst220 ), 0.001 ) );

									if ( ( nodeConst217.y > 0.0 ) ) {

										nodeVar150 = ( 2.85 - nodeConst200 );

									} else {

										nodeVar150 = nodeConst200;

									}

									let nodeConst222 = ( nodeVar150 / max( abs( nodeConst217.y ), 0.001 ) );

									if ( ( nodeConst219 < min( nodeConst221, nodeConst222 ) ) ) {

										let nodeConst223 = min( nodeConst219, min( nodeConst221, nodeConst222 ) );
										let nodeConst224 = vec3<f32>( ( nodeConst198 + ( nodeConst220 * nodeConst223 ) ), ( nodeConst200 + ( nodeConst217.y * nodeConst223 ) ), ( nodeConst218 * nodeConst223 ) );
										let nodeConst225 = ( nodeConst224.y / 0.42 );
										let nodeConst226 = ( fract( nodeConst225 ) - 0.1 );
										let nodeConst227 = floor( nodeConst225 );
										let nodeConst228 = ( ( nodeConst224.x / 0.17 ) + ( fn5( u32( ( nodeConst227 + nodeConst201 ) ) ) * 3.0 ) );
										let nodeConst229 = fn5( u32( ( ( ( floor( ( nodeConst228 / 3.4 ) ) + ( nodeConst227 * 57.0 ) ) + ( nodeConst201 * 7.0 ) ) + 1000.0 ) ) );
										let nodeConst230 = fn5( u32( ( nodeConst229 * 977.0 ) ) );

										if ( ( nodeConst230 < 0.4 ) ) {

											nodeVar151 = vec3<f32>( 0.34, 0.09, 0.05 );

										} else {


											if ( ( nodeConst230 < 0.55 ) ) {

												nodeVar152 = vec3<f32>( 0.4, 0.27, 0.08 );

											} else {


												if ( ( nodeConst230 < 0.72 ) ) {

													nodeVar153 = vec3<f32>( 0.12, 0.2, 0.12 );

												} else {


													if ( ( nodeConst230 < 0.88 ) ) {

														nodeVar154 = vec3<f32>( 0.42, 0.36, 0.25 );

													} else {

														nodeVar154 = vec3<f32>( 0.1, 0.17, 0.22 );

													}

													nodeVar153 = nodeVar154;

												}

												nodeVar152 = nodeVar153;

											}

											nodeVar151 = nodeVar152;

										}

										let nodeConst231 = abs( ( fract( nodeConst228 ) - 0.5 ) );

										if ( ( nodeConst5.x > nodeConst5.z ) ) {

											nodeVar155 = v_positionWorld.z;

										} else {

											nodeVar155 = v_positionWorld.x;

										}

										let nodeConst215 = smoothstep( 0.09, 0.025, max( fwidth( nodeVar155 ), fwidth( v_positionWorld.y ) ) );
										nodeVar148 = mix( vec3<f32>( 0.14, 0.095, 0.06 ), mix( mix( ( vec3<f32>( 0.1, 0.068, 0.042 ) * vec3<f32>( ( ( smoothstep( 0.9, 0.2, nodeConst226 ) * 0.7 ) + 0.45 ) ) ), ( ( nodeVar151 * vec3<f32>( 0.75 ) ) * vec3<f32>( ( ( nodeConst231 * -1.1 ) + 1.15 ) ) ), ( ( ( ( ( step( 0.0, nodeConst226 ) * step( nodeConst226, ( ( ( nodeConst229 * 0.4 ) + 0.34 ) - ( ( ( nodeConst231 * nodeConst231 ) * nodeConst231 ) * 1.6 ) ) ) ) * step( nodeConst231, ( ( nodeConst229 * 0.12 ) + 0.32 ) ) ) * step( 0.2, nodeConst230 ) ) * step( 0.07, fn5( u32( ( ( floor( nodeConst228 ) + ( nodeConst227 * 31.0 ) ) + nodeConst201 ) ) ) ) ) * step( 0.5, nodeConst227 ) ) ), vec3<f32>( 0.17, 0.1, 0.05 ), step( nodeConst226, 0.0 ) ), nodeConst215 );

									} else {


										if ( ( nodeConst221 < nodeConst222 ) ) {

											nodeVar156 = vec3<f32>( 0.2, 0.17, 0.125 );

										} else {


											if ( ( nodeConst217.y > 0.0 ) ) {

												nodeVar157 = vec3<f32>( 0.11, 0.095, 0.075 );

											} else {

												nodeVar157 = vec3<f32>( 0.13, 0.105, 0.085 );

											}

											nodeVar156 = nodeVar157;

										}

										nodeVar148 = nodeVar156;

									}

									nodeVar158 = nodeVar148;
									let nodeConst223 = min( nodeConst219, min( nodeConst221, nodeConst222 ) );
									let nodeConst224 = vec3<f32>( ( nodeConst198 + ( nodeConst220 * nodeConst223 ) ), ( nodeConst200 + ( nodeConst217.y * nodeConst223 ) ), ( nodeConst218 * nodeConst223 ) );
									let nodeConst232 = vec3<f32>( ( nodeConst197 * ( ( fn5( u32( ( nodeConst201 + 15.0 ) ) ) * 0.4 ) + 0.3 ) ), 2.3, ( nodeConst216 * 0.55 ) );
									let nodeConst233 = ( nodeConst224 - nodeConst232 );
									let nodeConst234 = dot( nodeConst233, nodeConst233 );
									nodeVar159 = ( 1.5 / ( ( ( ( nodeConst234 * nodeConst234 ) * 0.55 ) + nodeConst234 ) + 0.4 ) );
									let nodeConst235 = ( ( ( fn5( u32( ( nodeConst201 + 21.0 ) ) ) * 0.4 ) + 0.85 ) / nodeConst218 );
									let nodeConst236 = abs( ( ( nodeConst198 + ( nodeConst220 * nodeConst235 ) ) - ( nodeConst197 * ( ( fn5( u32( ( nodeConst201 + 22.0 ) ) ) * 0.45 ) + 0.2 ) ) ) );
									let nodeConst237 = ( nodeConst236 / 0.1 );
									let nodeConst238 = ( nodeConst200 + ( nodeConst217.y * nodeConst235 ) );
									let nodeConst239 = ( ( nodeConst238 - 1.58 ) / 0.135 );
									let nodeConst240 = ( ( max( step( ( ( nodeConst237 * nodeConst237 ) + ( nodeConst239 * nodeConst239 ) ), 1.0 ), step( nodeConst236, ( mix( 0.17, 0.23, smoothstep( 0.9, 1.3, nodeConst238 ) ) * smoothstep( 1.47, 1.36, nodeConst238 ) ) ) ) * step( nodeConst235, nodeConst223 ) ) * step( 0.25, fn5( u32( ( nodeConst201 + 23.0 ) ) ) ) );
									nodeVar158 = mix( nodeVar158, vec3<f32>( 0.07, 0.06, 0.06 ), nodeConst240 );
									nodeVar159 = mix( nodeVar159, 0.45, nodeConst240 );
									let nodeConst241 = ( 0.35 / nodeConst218 );
									let nodeConst242 = ( nodeConst200 + ( nodeConst217.y * nodeConst241 ) );
									let nodeConst243 = step( 0.8500000000000001, nodeConst242 );
									let nodeConst244 = ( ( step( nodeConst242, 0.92 ) * step( ( nodeConst198 + ( nodeConst220 * nodeConst241 ) ), ( nodeConst197 - 1.0 ) ) ) * step( nodeConst241, nodeConst223 ) );
									nodeVar158 = mix( nodeVar158, mix( vec3<f32>( 0.11, 0.06, 0.035 ), vec3<f32>( 0.3, 0.24, 0.17 ), nodeConst243 ), nodeConst244 );
									nodeVar159 = mix( nodeVar159, mix( 0.16, 1.0, nodeConst243 ), nodeConst244 );
									let nodeConst245 = ( nodeConst232.z / nodeConst218 );
									let nodeConst246 = ( ( nodeConst198 + ( nodeConst220 * nodeConst245 ) ) - nodeConst232.x );
									let nodeConst247 = ( ( nodeConst200 + ( nodeConst217.y * nodeConst245 ) ) - nodeConst232.y );
									let nodeConst248 = ( step( ( ( nodeConst246 * nodeConst246 ) + ( nodeConst247 * nodeConst247 ) ), 0.006 ) * step( nodeConst245, nodeConst223 ) );
									nodeVar119 = vec4<f32>( mix( nodeVar158, vec3<f32>( 1.0, 1.0, 1.0 ), nodeConst248 ), max( mix( nodeVar159, 4.0, nodeConst248 ), 0.02 ) );
									

								}

								

							}


							if ( ( nodeVar119.w > 0.0 ) ) {

								nodeVar160 = 0.25;

							} else {

								nodeVar160 = 1.0;

							}

							nodeVar118 = ( nodeVar119.xyz * vec3<f32>( nodeVar160 ) );

						} else {


							if ( ( nodeConst3 == 20.0 ) ) {

								let nodeConst79 = ( nodeVarying10 * vec4<f32>( 255.0 ) );
								let nodeConst190 = floor( ( nodeConst79.z / 4.0 ) );
								let nodeConst189 = floor( ( nodeConst79.w / 4.0 ) );
								let nodeConst249 = fn5( u32( ( ( nodeConst190 * 17.0 ) + nodeConst189 ) ) );
								let nodeConst250 = step( nodeConst249, 0.42 );

								if ( ( nodeConst250 > 0.5 ) ) {

									let nodeConst251 = fn5( u32( ( ( ( nodeConst190 * 3.0 ) + ( nodeConst189 * 7.0 ) ) + 40.0 ) ) );

									if ( ( nodeConst251 < 0.3 ) ) {

										nodeVar163 = vec3<f32>( 1.0, 0.36, 0.08 );

									} else {


										if ( ( nodeConst251 < 0.5 ) ) {

											nodeVar164 = vec3<f32>( 1.0, 0.1, 0.05 );

										} else {


											if ( ( nodeConst251 < 0.62 ) ) {

												nodeVar165 = vec3<f32>( 0.16, 0.8, 0.62 );

											} else {

												nodeVar165 = nodeUniform5.value[ i32( floor( ( nodeConst79.y + 0.5 ) ) ) ].xyz;

											}

											nodeVar164 = nodeVar165;

										}

										nodeVar163 = nodeVar164;

									}


									if ( nodeConst188 ) {

										let nodeConst191 = ( ( ( nodeConst79.z - ( nodeConst190 * 4.0 ) ) - 1.0 ) * 0.5 );
										let nodeConst192 = ( nodeConst189 > 31.5 );

										if ( nodeConst192 ) {

											nodeVar167 = 32.0;

										} else {

											nodeVar167 = 0.0;

										}

										let nodeConst193 = max( ( ( nodeConst189 - nodeVar167 ) / 6.0 ), 1.0 );
										let nodeConst194 = ( nodeConst193 * 3.4 );
										let nodeConst195 = max( floor( ( ( nodeConst194 / 2.7 ) + 0.5 ) ), 1.0 );
										let nodeConst196 = ( clamp( nodeConst191, 0.0, 0.9999 ) * nodeConst195 );
										let nodeConst201 = ( ( ( nodeConst190 * 11.0 ) + ( floor( nodeConst196 ) * 3.0 ) ) + tsl_mod_float( nodeConst190, 7.0 ) );
										let nodeConst197 = ( nodeConst194 / nodeConst195 );
										let nodeConst198 = ( fract( nodeConst196 ) * nodeConst197 );
										let nodeConst205 = ( ( ( nodeConst198 - ( nodeConst197 * 0.5 ) ) / 0.5 ) + 1.0 );
										let nodeConst206 = floor( ( fn5( u32( ( ( ( nodeConst201 * 5.0 ) + ( floor( nodeConst205 ) * 3.0 ) ) + 200.0 ) ) ) * 7.99 ) );
										let nodeConst199 = ( ( ( nodeConst79.w - ( nodeConst189 * 4.0 ) ) - 1.0 ) * 0.5 );
										let nodeConst200 = ( nodeConst199 * 3.4 );
										let nodeConst207 = ( ( ( nodeConst200 - 1.55 ) / 0.5 ) + 0.5 );
										nodeVar166 = vec2<f32>( ( ( tsl_mod_float( nodeConst206, 4.0 ) + fract( nodeConst205 ) ) / 4.0 ), ( 1.0 - ( ( ( floor( ( nodeConst206 / 4.0 ) ) + 8.0 ) + ( 1.0 - nodeConst207 ) ) / 10.0 ) ) );

									} else {

										let nodeConst192 = ( nodeConst189 > 31.5 );

										if ( nodeConst192 ) {

											nodeVar169 = 32.0;

										} else {

											nodeVar169 = 0.0;

										}

										let nodeConst193 = max( ( ( nodeConst189 - nodeVar169 ) / 6.0 ), 1.0 );

										if ( ( nodeConst193 < 1.45 ) ) {

											nodeVar168 = 1.0;

										} else {


											if ( ( nodeConst193 < 2.4 ) ) {

												nodeVar170 = 2.0;

											} else {

												nodeVar170 = 4.0;

											}

											nodeVar168 = nodeVar170;

										}


										if ( nodeConst192 ) {

											let nodeConst199 = ( ( ( nodeConst79.w - ( nodeConst189 * 4.0 ) ) - 1.0 ) * 0.5 );
											nodeVar171 = ( 1.0 - nodeConst199 );

										} else {

											let nodeConst191 = ( ( ( nodeConst79.z - ( nodeConst190 * 4.0 ) ) - 1.0 ) * 0.5 );
											nodeVar171 = nodeConst191;

										}

										let nodeConst208 = ( clamp( nodeVar171, 0.0, 0.999 ) * nodeVar168 );
										let nodeConst209 = floor( nodeConst208 );

										if ( nodeConst192 ) {

											let nodeConst191 = ( ( ( nodeConst79.z - ( nodeConst190 * 4.0 ) ) - 1.0 ) * 0.5 );
											let nodeConst210 = ( nodeConst193 / nodeVar168 );
											let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
											nodeVar172 = ( ( ( nodeConst191 - 0.5 ) / nodeConst211 ) + 0.5 );

										} else {

											let nodeConst210 = ( nodeConst193 / nodeVar168 );
											let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
											let nodeConst212 = ( ( ( ( fract( nodeConst208 ) - 0.5 ) * nodeConst210 ) / nodeConst211 ) + 0.5 );
											nodeVar172 = nodeConst212;

										}


										if ( nodeConst192 ) {

											let nodeConst210 = ( nodeConst193 / nodeVar168 );
											let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
											let nodeConst212 = ( ( ( ( fract( nodeConst208 ) - 0.5 ) * nodeConst210 ) / nodeConst211 ) + 0.5 );
											nodeVar173 = ( 1.0 - nodeConst212 );

										} else {

											let nodeConst199 = ( ( ( nodeConst79.w - ( nodeConst189 * 4.0 ) ) - 1.0 ) * 0.5 );
											let nodeConst210 = ( nodeConst193 / nodeVar168 );
											let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
											nodeVar173 = ( ( ( nodeConst199 - 0.5 ) / nodeConst211 ) + 0.5 );

										}

										nodeVar166 = vec2<f32>( ( ( ( ( 4.0 - nodeVar168 ) + nodeConst209 ) + nodeVar172 ) / 4.0 ), ( 1.0 - ( ( tsl_mod_float( nodeConst190, 8.0 ) + ( 1.0 - nodeVar173 ) ) / 10.0 ) ) );

									}

									nodeVar133 = textureSample( nodeUniform6, nodeUniform6_sampler, nodeVar166 );

									if ( nodeConst188 ) {

										let nodeConst191 = ( ( ( nodeConst79.z - ( nodeConst190 * 4.0 ) ) - 1.0 ) * 0.5 );
										let nodeConst192 = ( nodeConst189 > 31.5 );

										if ( nodeConst192 ) {

											nodeVar175 = 32.0;

										} else {

											nodeVar175 = 0.0;

										}

										let nodeConst193 = max( ( ( nodeConst189 - nodeVar175 ) / 6.0 ), 1.0 );
										let nodeConst194 = ( nodeConst193 * 3.4 );
										let nodeConst195 = max( floor( ( ( nodeConst194 / 2.7 ) + 0.5 ) ), 1.0 );
										let nodeConst196 = ( clamp( nodeConst191, 0.0, 0.9999 ) * nodeConst195 );
										let nodeConst197 = ( nodeConst194 / nodeConst195 );
										let nodeConst198 = ( fract( nodeConst196 ) * nodeConst197 );
										let nodeConst205 = ( ( ( nodeConst198 - ( nodeConst197 * 0.5 ) ) / 0.5 ) + 1.0 );
										let nodeConst199 = ( ( ( nodeConst79.w - ( nodeConst189 * 4.0 ) ) - 1.0 ) * 0.5 );
										let nodeConst200 = ( nodeConst199 * 3.4 );
										let nodeConst207 = ( ( ( nodeConst200 - 1.55 ) / 0.5 ) + 0.5 );
										nodeVar174 = ( ( ( ( step( 0.0, nodeConst205 ) * step( nodeConst205, 1.999 ) ) * step( abs( ( fract( nodeConst205 ) - 0.5 ) ), 0.44 ) ) * step( 0.0, nodeConst207 ) ) * step( nodeConst207, 1.0 ) );

									} else {

										let nodeConst192 = ( nodeConst189 > 31.5 );

										if ( nodeConst192 ) {

											let nodeConst191 = ( ( ( nodeConst79.z - ( nodeConst190 * 4.0 ) ) - 1.0 ) * 0.5 );

											if ( nodeConst192 ) {

												nodeVar177 = 32.0;

											} else {

												nodeVar177 = 0.0;

											}

											let nodeConst193 = max( ( ( nodeConst189 - nodeVar177 ) / 6.0 ), 1.0 );

											if ( ( nodeConst193 < 1.45 ) ) {

												nodeVar178 = 1.0;

											} else {


												if ( ( nodeConst193 < 2.4 ) ) {

													nodeVar179 = 2.0;

												} else {

													nodeVar179 = 4.0;

												}

												nodeVar178 = nodeVar179;

											}

											let nodeConst210 = ( nodeConst193 / nodeVar178 );
											let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
											nodeVar176 = ( ( ( nodeConst191 - 0.5 ) / nodeConst211 ) + 0.5 );

										} else {


											if ( nodeConst192 ) {

												let nodeConst199 = ( ( ( nodeConst79.w - ( nodeConst189 * 4.0 ) ) - 1.0 ) * 0.5 );
												nodeVar180 = ( 1.0 - nodeConst199 );

											} else {

												let nodeConst191 = ( ( ( nodeConst79.z - ( nodeConst190 * 4.0 ) ) - 1.0 ) * 0.5 );
												nodeVar180 = nodeConst191;

											}


											if ( nodeConst192 ) {

												nodeVar182 = 32.0;

											} else {

												nodeVar182 = 0.0;

											}

											let nodeConst193 = max( ( ( nodeConst189 - nodeVar182 ) / 6.0 ), 1.0 );

											if ( ( nodeConst193 < 1.45 ) ) {

												nodeVar181 = 1.0;

											} else {


												if ( ( nodeConst193 < 2.4 ) ) {

													nodeVar183 = 2.0;

												} else {

													nodeVar183 = 4.0;

												}

												nodeVar181 = nodeVar183;

											}

											let nodeConst208 = ( clamp( nodeVar180, 0.0, 0.999 ) * nodeVar181 );
											let nodeConst210 = ( nodeConst193 / nodeVar181 );
											let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
											let nodeConst212 = ( ( ( ( fract( nodeConst208 ) - 0.5 ) * nodeConst210 ) / nodeConst211 ) + 0.5 );
											nodeVar176 = nodeConst212;

										}


										if ( nodeConst192 ) {


											if ( nodeConst192 ) {

												let nodeConst199 = ( ( ( nodeConst79.w - ( nodeConst189 * 4.0 ) ) - 1.0 ) * 0.5 );
												nodeVar185 = ( 1.0 - nodeConst199 );

											} else {

												let nodeConst191 = ( ( ( nodeConst79.z - ( nodeConst190 * 4.0 ) ) - 1.0 ) * 0.5 );
												nodeVar185 = nodeConst191;

											}


											if ( nodeConst192 ) {

												nodeVar187 = 32.0;

											} else {

												nodeVar187 = 0.0;

											}

											let nodeConst193 = max( ( ( nodeConst189 - nodeVar187 ) / 6.0 ), 1.0 );

											if ( ( nodeConst193 < 1.45 ) ) {

												nodeVar186 = 1.0;

											} else {


												if ( ( nodeConst193 < 2.4 ) ) {

													nodeVar188 = 2.0;

												} else {

													nodeVar188 = 4.0;

												}

												nodeVar186 = nodeVar188;

											}

											let nodeConst208 = ( clamp( nodeVar185, 0.0, 0.999 ) * nodeVar186 );
											let nodeConst210 = ( nodeConst193 / nodeVar186 );
											let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
											let nodeConst212 = ( ( ( ( fract( nodeConst208 ) - 0.5 ) * nodeConst210 ) / nodeConst211 ) + 0.5 );
											nodeVar184 = ( 1.0 - nodeConst212 );

										} else {

											let nodeConst199 = ( ( ( nodeConst79.w - ( nodeConst189 * 4.0 ) ) - 1.0 ) * 0.5 );

											if ( nodeConst192 ) {

												nodeVar189 = 32.0;

											} else {

												nodeVar189 = 0.0;

											}

											let nodeConst193 = max( ( ( nodeConst189 - nodeVar189 ) / 6.0 ), 1.0 );

											if ( ( nodeConst193 < 1.45 ) ) {

												nodeVar190 = 1.0;

											} else {


												if ( ( nodeConst193 < 2.4 ) ) {

													nodeVar191 = 2.0;

												} else {

													nodeVar191 = 4.0;

												}

												nodeVar190 = nodeVar191;

											}

											let nodeConst210 = ( nodeConst193 / nodeVar190 );
											let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
											nodeVar184 = ( ( ( nodeConst199 - 0.5 ) / nodeConst211 ) + 0.5 );

										}

										nodeVar174 = ( ( ( ( step( 0.0, nodeVar176 ) * step( nodeVar176, 1.0 ) ) * step( 0.0, nodeVar184 ) ) * step( nodeVar184, 1.0 ) ) * step( 0.5, nodeConst189 ) );

									}

									let nodeConst213 = ( nodeVar133.x * nodeVar174 );
									nodeVar162 = mix( vec3<f32>( 0.022, 0.022, 0.026 ), ( ( nodeVar163 * vec3<f32>( 0.3 ) ) + vec3<f32>( 0.06 ) ), nodeConst213 );

								} else {

									let nodeConst252 = step( 0.8, nodeConst249 );

									if ( ( nodeConst252 > 0.5 ) ) {


										if ( nodeConst188 ) {

											let nodeConst191 = ( ( ( nodeConst79.z - ( nodeConst190 * 4.0 ) ) - 1.0 ) * 0.5 );
											let nodeConst192 = ( nodeConst189 > 31.5 );

											if ( nodeConst192 ) {

												nodeVar194 = 32.0;

											} else {

												nodeVar194 = 0.0;

											}

											let nodeConst193 = max( ( ( nodeConst189 - nodeVar194 ) / 6.0 ), 1.0 );
											let nodeConst194 = ( nodeConst193 * 3.4 );
											let nodeConst195 = max( floor( ( ( nodeConst194 / 2.7 ) + 0.5 ) ), 1.0 );
											let nodeConst196 = ( clamp( nodeConst191, 0.0, 0.9999 ) * nodeConst195 );
											let nodeConst201 = ( ( ( nodeConst190 * 11.0 ) + ( floor( nodeConst196 ) * 3.0 ) ) + tsl_mod_float( nodeConst190, 7.0 ) );
											let nodeConst197 = ( nodeConst194 / nodeConst195 );
											let nodeConst198 = ( fract( nodeConst196 ) * nodeConst197 );
											let nodeConst205 = ( ( ( nodeConst198 - ( nodeConst197 * 0.5 ) ) / 0.5 ) + 1.0 );
											let nodeConst206 = floor( ( fn5( u32( ( ( ( nodeConst201 * 5.0 ) + ( floor( nodeConst205 ) * 3.0 ) ) + 200.0 ) ) ) * 7.99 ) );
											let nodeConst199 = ( ( ( nodeConst79.w - ( nodeConst189 * 4.0 ) ) - 1.0 ) * 0.5 );
											let nodeConst200 = ( nodeConst199 * 3.4 );
											let nodeConst207 = ( ( ( nodeConst200 - 1.55 ) / 0.5 ) + 0.5 );
											nodeVar193 = vec2<f32>( ( ( tsl_mod_float( nodeConst206, 4.0 ) + fract( nodeConst205 ) ) / 4.0 ), ( 1.0 - ( ( ( floor( ( nodeConst206 / 4.0 ) ) + 8.0 ) + ( 1.0 - nodeConst207 ) ) / 10.0 ) ) );

										} else {

											let nodeConst192 = ( nodeConst189 > 31.5 );

											if ( nodeConst192 ) {

												nodeVar196 = 32.0;

											} else {

												nodeVar196 = 0.0;

											}

											let nodeConst193 = max( ( ( nodeConst189 - nodeVar196 ) / 6.0 ), 1.0 );

											if ( ( nodeConst193 < 1.45 ) ) {

												nodeVar195 = 1.0;

											} else {


												if ( ( nodeConst193 < 2.4 ) ) {

													nodeVar197 = 2.0;

												} else {

													nodeVar197 = 4.0;

												}

												nodeVar195 = nodeVar197;

											}


											if ( nodeConst192 ) {

												let nodeConst199 = ( ( ( nodeConst79.w - ( nodeConst189 * 4.0 ) ) - 1.0 ) * 0.5 );
												nodeVar198 = ( 1.0 - nodeConst199 );

											} else {

												let nodeConst191 = ( ( ( nodeConst79.z - ( nodeConst190 * 4.0 ) ) - 1.0 ) * 0.5 );
												nodeVar198 = nodeConst191;

											}

											let nodeConst208 = ( clamp( nodeVar198, 0.0, 0.999 ) * nodeVar195 );
											let nodeConst209 = floor( nodeConst208 );

											if ( nodeConst192 ) {

												let nodeConst191 = ( ( ( nodeConst79.z - ( nodeConst190 * 4.0 ) ) - 1.0 ) * 0.5 );
												let nodeConst210 = ( nodeConst193 / nodeVar195 );
												let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
												nodeVar199 = ( ( ( nodeConst191 - 0.5 ) / nodeConst211 ) + 0.5 );

											} else {

												let nodeConst210 = ( nodeConst193 / nodeVar195 );
												let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
												let nodeConst212 = ( ( ( ( fract( nodeConst208 ) - 0.5 ) * nodeConst210 ) / nodeConst211 ) + 0.5 );
												nodeVar199 = nodeConst212;

											}


											if ( nodeConst192 ) {

												let nodeConst210 = ( nodeConst193 / nodeVar195 );
												let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
												let nodeConst212 = ( ( ( ( fract( nodeConst208 ) - 0.5 ) * nodeConst210 ) / nodeConst211 ) + 0.5 );
												nodeVar200 = ( 1.0 - nodeConst212 );

											} else {

												let nodeConst199 = ( ( ( nodeConst79.w - ( nodeConst189 * 4.0 ) ) - 1.0 ) * 0.5 );
												let nodeConst210 = ( nodeConst193 / nodeVar195 );
												let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
												nodeVar200 = ( ( ( nodeConst199 - 0.5 ) / nodeConst211 ) + 0.5 );

											}

											nodeVar193 = vec2<f32>( ( ( ( ( 4.0 - nodeVar195 ) + nodeConst209 ) + nodeVar199 ) / 4.0 ), ( 1.0 - ( ( tsl_mod_float( nodeConst190, 8.0 ) + ( 1.0 - nodeVar200 ) ) / 10.0 ) ) );

										}

										nodeVar133 = textureSample( nodeUniform6, nodeUniform6_sampler, nodeVar193 );

										if ( nodeConst188 ) {

											let nodeConst191 = ( ( ( nodeConst79.z - ( nodeConst190 * 4.0 ) ) - 1.0 ) * 0.5 );
											let nodeConst192 = ( nodeConst189 > 31.5 );

											if ( nodeConst192 ) {

												nodeVar202 = 32.0;

											} else {

												nodeVar202 = 0.0;

											}

											let nodeConst193 = max( ( ( nodeConst189 - nodeVar202 ) / 6.0 ), 1.0 );
											let nodeConst194 = ( nodeConst193 * 3.4 );
											let nodeConst195 = max( floor( ( ( nodeConst194 / 2.7 ) + 0.5 ) ), 1.0 );
											let nodeConst196 = ( clamp( nodeConst191, 0.0, 0.9999 ) * nodeConst195 );
											let nodeConst197 = ( nodeConst194 / nodeConst195 );
											let nodeConst198 = ( fract( nodeConst196 ) * nodeConst197 );
											let nodeConst205 = ( ( ( nodeConst198 - ( nodeConst197 * 0.5 ) ) / 0.5 ) + 1.0 );
											let nodeConst199 = ( ( ( nodeConst79.w - ( nodeConst189 * 4.0 ) ) - 1.0 ) * 0.5 );
											let nodeConst200 = ( nodeConst199 * 3.4 );
											let nodeConst207 = ( ( ( nodeConst200 - 1.55 ) / 0.5 ) + 0.5 );
											nodeVar201 = ( ( ( ( step( 0.0, nodeConst205 ) * step( nodeConst205, 1.999 ) ) * step( abs( ( fract( nodeConst205 ) - 0.5 ) ), 0.44 ) ) * step( 0.0, nodeConst207 ) ) * step( nodeConst207, 1.0 ) );

										} else {

											let nodeConst192 = ( nodeConst189 > 31.5 );

											if ( nodeConst192 ) {

												let nodeConst191 = ( ( ( nodeConst79.z - ( nodeConst190 * 4.0 ) ) - 1.0 ) * 0.5 );

												if ( nodeConst192 ) {

													nodeVar204 = 32.0;

												} else {

													nodeVar204 = 0.0;

												}

												let nodeConst193 = max( ( ( nodeConst189 - nodeVar204 ) / 6.0 ), 1.0 );

												if ( ( nodeConst193 < 1.45 ) ) {

													nodeVar205 = 1.0;

												} else {


													if ( ( nodeConst193 < 2.4 ) ) {

														nodeVar206 = 2.0;

													} else {

														nodeVar206 = 4.0;

													}

													nodeVar205 = nodeVar206;

												}

												let nodeConst210 = ( nodeConst193 / nodeVar205 );
												let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
												nodeVar203 = ( ( ( nodeConst191 - 0.5 ) / nodeConst211 ) + 0.5 );

											} else {


												if ( nodeConst192 ) {

													let nodeConst199 = ( ( ( nodeConst79.w - ( nodeConst189 * 4.0 ) ) - 1.0 ) * 0.5 );
													nodeVar207 = ( 1.0 - nodeConst199 );

												} else {

													let nodeConst191 = ( ( ( nodeConst79.z - ( nodeConst190 * 4.0 ) ) - 1.0 ) * 0.5 );
													nodeVar207 = nodeConst191;

												}


												if ( nodeConst192 ) {

													nodeVar209 = 32.0;

												} else {

													nodeVar209 = 0.0;

												}

												let nodeConst193 = max( ( ( nodeConst189 - nodeVar209 ) / 6.0 ), 1.0 );

												if ( ( nodeConst193 < 1.45 ) ) {

													nodeVar208 = 1.0;

												} else {


													if ( ( nodeConst193 < 2.4 ) ) {

														nodeVar210 = 2.0;

													} else {

														nodeVar210 = 4.0;

													}

													nodeVar208 = nodeVar210;

												}

												let nodeConst208 = ( clamp( nodeVar207, 0.0, 0.999 ) * nodeVar208 );
												let nodeConst210 = ( nodeConst193 / nodeVar208 );
												let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
												let nodeConst212 = ( ( ( ( fract( nodeConst208 ) - 0.5 ) * nodeConst210 ) / nodeConst211 ) + 0.5 );
												nodeVar203 = nodeConst212;

											}


											if ( nodeConst192 ) {


												if ( nodeConst192 ) {

													let nodeConst199 = ( ( ( nodeConst79.w - ( nodeConst189 * 4.0 ) ) - 1.0 ) * 0.5 );
													nodeVar212 = ( 1.0 - nodeConst199 );

												} else {

													let nodeConst191 = ( ( ( nodeConst79.z - ( nodeConst190 * 4.0 ) ) - 1.0 ) * 0.5 );
													nodeVar212 = nodeConst191;

												}


												if ( nodeConst192 ) {

													nodeVar214 = 32.0;

												} else {

													nodeVar214 = 0.0;

												}

												let nodeConst193 = max( ( ( nodeConst189 - nodeVar214 ) / 6.0 ), 1.0 );

												if ( ( nodeConst193 < 1.45 ) ) {

													nodeVar213 = 1.0;

												} else {


													if ( ( nodeConst193 < 2.4 ) ) {

														nodeVar215 = 2.0;

													} else {

														nodeVar215 = 4.0;

													}

													nodeVar213 = nodeVar215;

												}

												let nodeConst208 = ( clamp( nodeVar212, 0.0, 0.999 ) * nodeVar213 );
												let nodeConst210 = ( nodeConst193 / nodeVar213 );
												let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
												let nodeConst212 = ( ( ( ( fract( nodeConst208 ) - 0.5 ) * nodeConst210 ) / nodeConst211 ) + 0.5 );
												nodeVar211 = ( 1.0 - nodeConst212 );

											} else {

												let nodeConst199 = ( ( ( nodeConst79.w - ( nodeConst189 * 4.0 ) ) - 1.0 ) * 0.5 );

												if ( nodeConst192 ) {

													nodeVar216 = 32.0;

												} else {

													nodeVar216 = 0.0;

												}

												let nodeConst193 = max( ( ( nodeConst189 - nodeVar216 ) / 6.0 ), 1.0 );

												if ( ( nodeConst193 < 1.45 ) ) {

													nodeVar217 = 1.0;

												} else {


													if ( ( nodeConst193 < 2.4 ) ) {

														nodeVar218 = 2.0;

													} else {

														nodeVar218 = 4.0;

													}

													nodeVar217 = nodeVar218;

												}

												let nodeConst210 = ( nodeConst193 / nodeVar217 );
												let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
												nodeVar211 = ( ( ( nodeConst199 - 0.5 ) / nodeConst211 ) + 0.5 );

											}

											nodeVar201 = ( ( ( ( step( 0.0, nodeVar203 ) * step( nodeVar203, 1.0 ) ) * step( 0.0, nodeVar211 ) ) * step( nodeVar211, 1.0 ) ) * step( 0.5, nodeConst189 ) );

										}

										let nodeConst213 = ( nodeVar133.x * nodeVar201 );
										nodeVar192 = mix( vec3<f32>( 0.42, 0.36, 0.25 ), vec3<f32>( 0.16, 0.02, 0.012 ), nodeConst213 );

									} else {

										let nodeConst251 = fn5( u32( ( ( ( nodeConst190 * 3.0 ) + ( nodeConst189 * 7.0 ) ) + 40.0 ) ) );

										if ( nodeConst188 ) {

											let nodeConst191 = ( ( ( nodeConst79.z - ( nodeConst190 * 4.0 ) ) - 1.0 ) * 0.5 );
											let nodeConst192 = ( nodeConst189 > 31.5 );

											if ( nodeConst192 ) {

												nodeVar220 = 32.0;

											} else {

												nodeVar220 = 0.0;

											}

											let nodeConst193 = max( ( ( nodeConst189 - nodeVar220 ) / 6.0 ), 1.0 );
											let nodeConst194 = ( nodeConst193 * 3.4 );
											let nodeConst195 = max( floor( ( ( nodeConst194 / 2.7 ) + 0.5 ) ), 1.0 );
											let nodeConst196 = ( clamp( nodeConst191, 0.0, 0.9999 ) * nodeConst195 );
											let nodeConst201 = ( ( ( nodeConst190 * 11.0 ) + ( floor( nodeConst196 ) * 3.0 ) ) + tsl_mod_float( nodeConst190, 7.0 ) );
											let nodeConst197 = ( nodeConst194 / nodeConst195 );
											let nodeConst198 = ( fract( nodeConst196 ) * nodeConst197 );
											let nodeConst205 = ( ( ( nodeConst198 - ( nodeConst197 * 0.5 ) ) / 0.5 ) + 1.0 );
											let nodeConst206 = floor( ( fn5( u32( ( ( ( nodeConst201 * 5.0 ) + ( floor( nodeConst205 ) * 3.0 ) ) + 200.0 ) ) ) * 7.99 ) );
											let nodeConst199 = ( ( ( nodeConst79.w - ( nodeConst189 * 4.0 ) ) - 1.0 ) * 0.5 );
											let nodeConst200 = ( nodeConst199 * 3.4 );
											let nodeConst207 = ( ( ( nodeConst200 - 1.55 ) / 0.5 ) + 0.5 );
											nodeVar219 = vec2<f32>( ( ( tsl_mod_float( nodeConst206, 4.0 ) + fract( nodeConst205 ) ) / 4.0 ), ( 1.0 - ( ( ( floor( ( nodeConst206 / 4.0 ) ) + 8.0 ) + ( 1.0 - nodeConst207 ) ) / 10.0 ) ) );

										} else {

											let nodeConst192 = ( nodeConst189 > 31.5 );

											if ( nodeConst192 ) {

												nodeVar222 = 32.0;

											} else {

												nodeVar222 = 0.0;

											}

											let nodeConst193 = max( ( ( nodeConst189 - nodeVar222 ) / 6.0 ), 1.0 );

											if ( ( nodeConst193 < 1.45 ) ) {

												nodeVar221 = 1.0;

											} else {


												if ( ( nodeConst193 < 2.4 ) ) {

													nodeVar223 = 2.0;

												} else {

													nodeVar223 = 4.0;

												}

												nodeVar221 = nodeVar223;

											}


											if ( nodeConst192 ) {

												let nodeConst199 = ( ( ( nodeConst79.w - ( nodeConst189 * 4.0 ) ) - 1.0 ) * 0.5 );
												nodeVar224 = ( 1.0 - nodeConst199 );

											} else {

												let nodeConst191 = ( ( ( nodeConst79.z - ( nodeConst190 * 4.0 ) ) - 1.0 ) * 0.5 );
												nodeVar224 = nodeConst191;

											}

											let nodeConst208 = ( clamp( nodeVar224, 0.0, 0.999 ) * nodeVar221 );
											let nodeConst209 = floor( nodeConst208 );

											if ( nodeConst192 ) {

												let nodeConst191 = ( ( ( nodeConst79.z - ( nodeConst190 * 4.0 ) ) - 1.0 ) * 0.5 );
												let nodeConst210 = ( nodeConst193 / nodeVar221 );
												let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
												nodeVar225 = ( ( ( nodeConst191 - 0.5 ) / nodeConst211 ) + 0.5 );

											} else {

												let nodeConst210 = ( nodeConst193 / nodeVar221 );
												let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
												let nodeConst212 = ( ( ( ( fract( nodeConst208 ) - 0.5 ) * nodeConst210 ) / nodeConst211 ) + 0.5 );
												nodeVar225 = nodeConst212;

											}


											if ( nodeConst192 ) {

												let nodeConst210 = ( nodeConst193 / nodeVar221 );
												let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
												let nodeConst212 = ( ( ( ( fract( nodeConst208 ) - 0.5 ) * nodeConst210 ) / nodeConst211 ) + 0.5 );
												nodeVar226 = ( 1.0 - nodeConst212 );

											} else {

												let nodeConst199 = ( ( ( nodeConst79.w - ( nodeConst189 * 4.0 ) ) - 1.0 ) * 0.5 );
												let nodeConst210 = ( nodeConst193 / nodeVar221 );
												let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
												nodeVar226 = ( ( ( nodeConst199 - 0.5 ) / nodeConst211 ) + 0.5 );

											}

											nodeVar219 = vec2<f32>( ( ( ( ( 4.0 - nodeVar221 ) + nodeConst209 ) + nodeVar225 ) / 4.0 ), ( 1.0 - ( ( tsl_mod_float( nodeConst190, 8.0 ) + ( 1.0 - nodeVar226 ) ) / 10.0 ) ) );

										}

										nodeVar133 = textureSample( nodeUniform6, nodeUniform6_sampler, nodeVar219 );

										if ( nodeConst188 ) {

											let nodeConst191 = ( ( ( nodeConst79.z - ( nodeConst190 * 4.0 ) ) - 1.0 ) * 0.5 );
											let nodeConst192 = ( nodeConst189 > 31.5 );

											if ( nodeConst192 ) {

												nodeVar228 = 32.0;

											} else {

												nodeVar228 = 0.0;

											}

											let nodeConst193 = max( ( ( nodeConst189 - nodeVar228 ) / 6.0 ), 1.0 );
											let nodeConst194 = ( nodeConst193 * 3.4 );
											let nodeConst195 = max( floor( ( ( nodeConst194 / 2.7 ) + 0.5 ) ), 1.0 );
											let nodeConst196 = ( clamp( nodeConst191, 0.0, 0.9999 ) * nodeConst195 );
											let nodeConst197 = ( nodeConst194 / nodeConst195 );
											let nodeConst198 = ( fract( nodeConst196 ) * nodeConst197 );
											let nodeConst205 = ( ( ( nodeConst198 - ( nodeConst197 * 0.5 ) ) / 0.5 ) + 1.0 );
											let nodeConst199 = ( ( ( nodeConst79.w - ( nodeConst189 * 4.0 ) ) - 1.0 ) * 0.5 );
											let nodeConst200 = ( nodeConst199 * 3.4 );
											let nodeConst207 = ( ( ( nodeConst200 - 1.55 ) / 0.5 ) + 0.5 );
											nodeVar227 = ( ( ( ( step( 0.0, nodeConst205 ) * step( nodeConst205, 1.999 ) ) * step( abs( ( fract( nodeConst205 ) - 0.5 ) ), 0.44 ) ) * step( 0.0, nodeConst207 ) ) * step( nodeConst207, 1.0 ) );

										} else {

											let nodeConst192 = ( nodeConst189 > 31.5 );

											if ( nodeConst192 ) {

												let nodeConst191 = ( ( ( nodeConst79.z - ( nodeConst190 * 4.0 ) ) - 1.0 ) * 0.5 );

												if ( nodeConst192 ) {

													nodeVar230 = 32.0;

												} else {

													nodeVar230 = 0.0;

												}

												let nodeConst193 = max( ( ( nodeConst189 - nodeVar230 ) / 6.0 ), 1.0 );

												if ( ( nodeConst193 < 1.45 ) ) {

													nodeVar231 = 1.0;

												} else {


													if ( ( nodeConst193 < 2.4 ) ) {

														nodeVar232 = 2.0;

													} else {

														nodeVar232 = 4.0;

													}

													nodeVar231 = nodeVar232;

												}

												let nodeConst210 = ( nodeConst193 / nodeVar231 );
												let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
												nodeVar229 = ( ( ( nodeConst191 - 0.5 ) / nodeConst211 ) + 0.5 );

											} else {


												if ( nodeConst192 ) {

													let nodeConst199 = ( ( ( nodeConst79.w - ( nodeConst189 * 4.0 ) ) - 1.0 ) * 0.5 );
													nodeVar233 = ( 1.0 - nodeConst199 );

												} else {

													let nodeConst191 = ( ( ( nodeConst79.z - ( nodeConst190 * 4.0 ) ) - 1.0 ) * 0.5 );
													nodeVar233 = nodeConst191;

												}


												if ( nodeConst192 ) {

													nodeVar235 = 32.0;

												} else {

													nodeVar235 = 0.0;

												}

												let nodeConst193 = max( ( ( nodeConst189 - nodeVar235 ) / 6.0 ), 1.0 );

												if ( ( nodeConst193 < 1.45 ) ) {

													nodeVar234 = 1.0;

												} else {


													if ( ( nodeConst193 < 2.4 ) ) {

														nodeVar236 = 2.0;

													} else {

														nodeVar236 = 4.0;

													}

													nodeVar234 = nodeVar236;

												}

												let nodeConst208 = ( clamp( nodeVar233, 0.0, 0.999 ) * nodeVar234 );
												let nodeConst210 = ( nodeConst193 / nodeVar234 );
												let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
												let nodeConst212 = ( ( ( ( fract( nodeConst208 ) - 0.5 ) * nodeConst210 ) / nodeConst211 ) + 0.5 );
												nodeVar229 = nodeConst212;

											}


											if ( nodeConst192 ) {


												if ( nodeConst192 ) {

													let nodeConst199 = ( ( ( nodeConst79.w - ( nodeConst189 * 4.0 ) ) - 1.0 ) * 0.5 );
													nodeVar238 = ( 1.0 - nodeConst199 );

												} else {

													let nodeConst191 = ( ( ( nodeConst79.z - ( nodeConst190 * 4.0 ) ) - 1.0 ) * 0.5 );
													nodeVar238 = nodeConst191;

												}


												if ( nodeConst192 ) {

													nodeVar240 = 32.0;

												} else {

													nodeVar240 = 0.0;

												}

												let nodeConst193 = max( ( ( nodeConst189 - nodeVar240 ) / 6.0 ), 1.0 );

												if ( ( nodeConst193 < 1.45 ) ) {

													nodeVar239 = 1.0;

												} else {


													if ( ( nodeConst193 < 2.4 ) ) {

														nodeVar241 = 2.0;

													} else {

														nodeVar241 = 4.0;

													}

													nodeVar239 = nodeVar241;

												}

												let nodeConst208 = ( clamp( nodeVar238, 0.0, 0.999 ) * nodeVar239 );
												let nodeConst210 = ( nodeConst193 / nodeVar239 );
												let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
												let nodeConst212 = ( ( ( ( fract( nodeConst208 ) - 0.5 ) * nodeConst210 ) / nodeConst211 ) + 0.5 );
												nodeVar237 = ( 1.0 - nodeConst212 );

											} else {

												let nodeConst199 = ( ( ( nodeConst79.w - ( nodeConst189 * 4.0 ) ) - 1.0 ) * 0.5 );

												if ( nodeConst192 ) {

													nodeVar242 = 32.0;

												} else {

													nodeVar242 = 0.0;

												}

												let nodeConst193 = max( ( ( nodeConst189 - nodeVar242 ) / 6.0 ), 1.0 );

												if ( ( nodeConst193 < 1.45 ) ) {

													nodeVar243 = 1.0;

												} else {


													if ( ( nodeConst193 < 2.4 ) ) {

														nodeVar244 = 2.0;

													} else {

														nodeVar244 = 4.0;

													}

													nodeVar243 = nodeVar244;

												}

												let nodeConst210 = ( nodeConst193 / nodeVar243 );
												let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
												nodeVar237 = ( ( ( nodeConst199 - 0.5 ) / nodeConst211 ) + 0.5 );

											}

											nodeVar227 = ( ( ( ( step( 0.0, nodeVar229 ) * step( nodeVar229, 1.0 ) ) * step( 0.0, nodeVar237 ) ) * step( nodeVar237, 1.0 ) ) * step( 0.5, nodeConst189 ) );

										}

										let nodeConst213 = ( nodeVar133.x * nodeVar227 );
										nodeVar192 = mix( mix( ( mix( nodeUniform5.value[ i32( floor( ( nodeConst79.y + 0.5 ) ) ) ].xyz, vec3<f32>( dot( nodeUniform5.value[ i32( floor( ( nodeConst79.y + 0.5 ) ) ) ].xyz, vec3<f32>( 0.2126, 0.7152, 0.0722 ) ) ), 0.55 ) * vec3<f32>( 0.22 ) ), vec3<f32>( 0.055, 0.035, 0.025 ), fn5( u32( ( nodeConst190 + 300.0 ) ) ) ), mix( vec3<f32>( 0.5, 0.42, 0.28 ), vec3<f32>( 0.42, 0.2, 0.07 ), step( 0.5, nodeConst251 ) ), nodeConst213 );

									}

									nodeVar162 = nodeVar192;

								}

								let nodeConst191 = ( ( ( nodeConst79.z - ( nodeConst190 * 4.0 ) ) - 1.0 ) * 0.5 );
								let nodeConst199 = ( ( ( nodeConst79.w - ( nodeConst189 * 4.0 ) ) - 1.0 ) * 0.5 );
								let nodeConst253 = ( min( max( ( ( max( abs( ( nodeConst191 - 0.5 ) ), abs( ( nodeConst199 - 0.5 ) ) ) - 0.46 ) * 25.0 ), 0.0 ), 1.0 ) * step( 0.5, nodeConst189 ) );
								nodeVar161 = mix( nodeVar162, vec3<f32>( 0.05, 0.045, 0.04 ), ( nodeConst253 * 0.8 ) );

							} else {

								normalWorldGeometry = normalize( v_normalWorldGeometry );
								let nodeConst5 = abs( normalWorldGeometry );
								let nodeConst6 = ( nodeConst5.y > 0.6 );

								if ( ( ( nodeConst3 == 27.0 ) && ( ! nodeConst6 ) ) ) {

									let nodeConst79 = ( nodeVarying10 * vec4<f32>( 255.0 ) );

									if ( ( nodeConst5.x > nodeConst5.z ) ) {

										nodeVar246 = v_positionWorld.z;

									} else {

										nodeVar246 = v_positionWorld.x;

									}

									let nodeConst254 = ( nodeVar246 / 1.5 );
									let nodeConst255 = fwidth( nodeConst254 );
									nodeVar245 = ( nodeUniform5.value[ i32( floor( ( nodeConst79.y + 0.5 ) ) ) ].xyz * vec3<f32>( ( 1.0 - ( ( ( 1.0 - smoothstep( ( 0.08 * 0.5 ), ( nodeConst255 + 0.04 ), abs( ( fract( ( nodeConst254 - 0.5 ) ) - 0.5 ) ) ) ) * ( 1.0 - smoothstep( 0.12, 0.5, nodeConst255 ) ) ) * 0.45 ) ) ) );

								} else {


									if ( ( ( nodeConst3 == 29.0 ) && nodeConst6 ) ) {

										let nodeConst79 = ( nodeVarying10 * vec4<f32>( 255.0 ) );
										nodeVar247 = ( nodeUniform5.value[ i32( floor( ( nodeConst79.y + 0.5 ) ) ) ].xyz * vec3<f32>( 0.16 ) );

									} else {


										if ( ( ( nodeConst3 == 25.0 ) && ( ! nodeConst6 ) ) ) {

											let nodeConst79 = ( nodeVarying10 * vec4<f32>( 255.0 ) );
											let nodeConst256 = smoothstep( 40.0, 220.0, length( ( v_positionWorld - render.cameraPosition ) ) );

											if ( ( nodeConst5.x > nodeConst5.z ) ) {

												nodeVar249 = v_positionWorld.z;

											} else {

												nodeVar249 = v_positionWorld.x;

											}

											let nodeConst81 = floor( ( nodeConst79.w + 0.5 ) );
											let nodeConst257 = ( nodeVar249 / 1.6 );
											let nodeConst258 = fwidth( nodeConst257 );
											let nodeConst259 = ( step( 0.1, fract( ( v_positionWorld.y / 3.8 ) ) ) * ( 1.0 - ( ( 1.0 - smoothstep( ( 0.08 * 0.5 ), ( nodeConst258 + 0.04 ), abs( ( fract( ( nodeConst257 - 0.5 ) ) - 0.5 ) ) ) ) * ( 1.0 - smoothstep( 0.12, 0.5, nodeConst258 ) ) ) ) );
											nodeVar248 = mix( ( nodeUniform5.value[ i32( floor( ( nodeConst79.y + 0.5 ) ) ) ].xyz * vec3<f32>( ( 1.0 - ( nodeConst256 * 0.55 ) ) ) ), mix( vec3<f32>( 0.026, 0.034, 0.044 ), vec3<f32>( 0.13, 0.125, 0.16 ), ( smoothstep( 0.35, 1.0, fract( ( v_positionWorld.y / 3.8 ) ) ) * ( ( fn5( u32( ( ( ( floor( ( nodeVar249 / 1.6 ) ) + ( floor( ( v_positionWorld.y / 3.8 ) ) * 131.0 ) ) + ( nodeConst81 * 17.0 ) ) + 500.0 ) ) ) * 0.8 ) + 0.2 ) ) ), ( mix( nodeConst259, 0.95, ( nodeConst256 * 0.6 ) ) * 0.88 ) );

										} else {


											if ( ( ( nodeConst3 == 19.0 ) && ( normalWorldGeometry.y > 0.6 ) ) ) {

												let nodeConst79 = ( nodeVarying10 * vec4<f32>( 255.0 ) );
												let nodeConst260 = floor( ( v_positionWorld.xz.x / 0.92 ) );
												let nodeConst261 = ( ( v_positionWorld.xz.y / 2.6 ) + ( fn5( u32( ( nodeConst260 + 5100.0 ) ) ) * 0.7 ) );
												let nodeConst262 = fn5( u32( ( ( ( floor( nodeConst261 ) * 29.0 ) + ( nodeConst260 * 131.0 ) ) + 6400.0 ) ) );
												let nodeConst263 = fract( ( nodeConst262 * 57.0 ) );
												let nodeConst264 = ( fwidth( v_positionWorld.xz.x ) + fwidth( v_positionWorld.xz.y ) );
												let nodeConst265 = smoothstep( 0.7, 0.15, nodeConst264 );

												if ( nodeConst6 ) {

													nodeVar251 = v_positionWorld.xz;

												} else {


													if ( ( nodeConst5.x > nodeConst5.z ) ) {

														nodeVar252 = v_positionWorld.z;

													} else {

														nodeVar252 = v_positionWorld.x;

													}

													nodeVar251 = vec2<f32>( nodeVar252, v_positionWorld.y );

												}

												let nodeConst7 = vec2<f32>( ( ( nodeVar251.x * 0.81 ) - ( nodeVar251.y * 0.59 ) ), ( ( nodeVar251.x * 0.59 ) + ( nodeVar251.y * 0.81 ) ) );
												nodeVar8 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 0.37 ) ) + vec2<f32>( 0.53, 0.29 ) ) );
												nodeVar3 = textureSample( nodeUniform0, nodeUniform0_sampler, ( nodeConst7 * vec2<f32>( 0.021 ) ) );
												nodeVar4 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 0.13 ) ) + vec2<f32>( 0.31, 0.17 ) ) );
												let nodeConst9 = smoothstep( 45.0, 6.0, length( ( v_positionWorld - render.cameraPosition ) ) );
												nodeVar9 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 1.9 ) ) + vec2<f32>( 0.17, 0.71 ) ) );
												let nodeConst10 = smoothstep( 18.0, 4.0, length( ( v_positionWorld - render.cameraPosition ) ) );
												let nodeConst11 = smoothstep( 0.4, 0.68, ( ( ( nodeVar3.x * 0.6 ) + ( nodeVar4.x * 0.4 ) ) + ( ( ( ( nodeVar8.y - 0.5 ) * nodeConst9 ) + ( ( nodeVar9.x - 0.5 ) * nodeConst10 ) ) * 0.2 ) ) );
												let nodeConst266 = ( fract( nodeConst261 ) * 2.6 );
												nodeVar250 = mix( ( mix( ( mix( nodeUniform5.value[ i32( floor( ( nodeConst79.y + 0.5 ) ) ) ].xyz, mix( mix( vec3<f32>( 0.12, 0.2, 0.19 ), vec3<f32>( 0.25, 0.09, 0.05 ), step( 0.92, nodeConst263 ) ), vec3<f32>( 0.3, 0.3, 0.29 ), step( 0.96, nodeConst263 ) ), ( ( step( 0.89, nodeConst263 ) * nodeConst265 ) * 0.8 ) ) * vec3<f32>( mix( 1.0, ( ( nodeConst262 * 0.5 ) + 0.74 ), nodeConst265 ) ) ), mix( vec3<f32>( 0.13, 0.05, 0.022 ), vec3<f32>( 0.24, 0.105, 0.045 ), nodeVar8.x ), ( smoothstep( 0.52, 0.78, ( ( ( ( nodeConst11 * 0.55 ) + ( ( smoothstep( 0.9, 0.0, nodeConst266 ) * nodeConst265 ) * 0.28 ) ) + ( ( ( nodeVar8.x - 0.5 ) * nodeConst9 ) * 0.5 ) ) + ( ( nodeConst262 * 0.2 ) * nodeConst265 ) ) ) * 0.75 ) ) * vec3<f32>( ( ( ( cos( ( v_positionWorld.xz.x * 54.63639397547466 ) ) * smoothstep( 0.05, 0.012, nodeConst264 ) ) * 0.16 ) + 1.0 ) ) ), vec3<f32>( 0.03, 0.024, 0.02 ), ( ( max( smoothstep( ( ( nodeConst264 * 0.7 ) + 0.03 ), 0.012, nodeConst266 ), smoothstep( ( 0.448 - ( nodeConst264 * 0.7 ) ), 0.455, ( abs( ( fract( ( v_positionWorld.xz.x / 0.92 ) ) - 0.5 ) ) * 0.92 ) ) ) * nodeConst265 ) * 0.7 ) );

											} else {


												if ( ( ( nodeConst3 == 19.0 ) || ( nodeConst3 == 38.0 ) ) ) {

													let nodeConst79 = ( nodeVarying10 * vec4<f32>( 255.0 ) );

													if ( nodeConst6 ) {

														nodeVar254 = v_positionWorld.x;

													} else {


														if ( ( nodeConst5.x > nodeConst5.z ) ) {

															nodeVar255 = v_positionWorld.z;

														} else {

															nodeVar255 = v_positionWorld.x;

														}

														nodeVar254 = nodeVar255;

													}

													let nodeConst267 = ( nodeVar254 / 0.5 );
													let nodeConst268 = fwidth( nodeConst267 );
													nodeVar253 = ( nodeUniform5.value[ i32( floor( ( nodeConst79.y + 0.5 ) ) ) ].xyz * vec3<f32>( ( 1.0 - ( ( ( 1.0 - smoothstep( ( 0.3 * 0.5 ), ( nodeConst268 + 0.15 ), abs( ( fract( ( nodeConst267 - 0.5 ) ) - 0.5 ) ) ) ) * ( 1.0 - smoothstep( 0.12, 0.5, nodeConst268 ) ) ) * 0.2 ) ) ) );

												} else {


													if ( ( ( nodeConst3 == 18.0 ) && ( normalWorldGeometry.y > 0.6 ) ) ) {

														let nodeConst79 = ( nodeVarying10 * vec4<f32>( 255.0 ) );
														let nodeConst65 = floor( ( v_positionWorld.xz.y / 0.74 ) );
														let nodeConst66 = vec2<f32>( ( ( v_positionWorld.xz.x / 1.16 ) + ( fn5( u32( ( nodeConst65 + 3100.0 ) ) ) * 0.8 ) ), ( v_positionWorld.xz.y / 0.74 ) );
														let nodeConst67 = fn5( u32( ( ( ( floor( nodeConst66.x ) * 13.0 ) + ( nodeConst65 * 173.0 ) ) + 7700.0 ) ) );
														let nodeConst68 = ( fwidth( v_positionWorld.xz.x ) + fwidth( v_positionWorld.xz.y ) );
														let nodeConst69 = smoothstep( 0.55, 0.12, nodeConst68 );
														let nodeConst70 = mix( 0.5, nodeConst67, nodeConst69 );

														if ( nodeConst6 ) {

															nodeVar257 = v_positionWorld.xz;

														} else {


															if ( ( nodeConst5.x > nodeConst5.z ) ) {

																nodeVar258 = v_positionWorld.z;

															} else {

																nodeVar258 = v_positionWorld.x;

															}

															nodeVar257 = vec2<f32>( nodeVar258, v_positionWorld.y );

														}

														let nodeConst7 = vec2<f32>( ( ( nodeVar257.x * 0.81 ) - ( nodeVar257.y * 0.59 ) ), ( ( nodeVar257.x * 0.59 ) + ( nodeVar257.y * 0.81 ) ) );
														nodeVar8 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 0.37 ) ) + vec2<f32>( 0.53, 0.29 ) ) );
														let nodeConst9 = smoothstep( 45.0, 6.0, length( ( v_positionWorld - render.cameraPosition ) ) );
														let nodeConst76 = fract( ( nodeConst67 * 71.0 ) );
														let nodeConst71 = ( fract( nodeConst66 ) - vec2<f32>( 0.5 ) );
														let nodeConst72 = ( ( 0.028 + ( nodeVar8.x * 0.03 ) ) * 1.0 );
														let nodeConst73 = max( ( ( abs( nodeConst71.x ) * 1.16 ) - ( 0.58 - nodeConst72 ) ), ( ( abs( nodeConst71.y ) * 0.74 ) - ( 0.37 - nodeConst72 ) ) );
														let nodeConst74 = ( smoothstep( ( ( nodeConst68 * -0.7 ) - 0.006 ), ( ( nodeConst68 * 0.7 ) + 0.006 ), nodeConst73 ) * nodeConst69 );
														let nodeConst75 = ( ( smoothstep( -0.05, -0.012, nodeConst73 ) * ( 1.0 - nodeConst74 ) ) * nodeConst9 );
														nodeVar4 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 0.13 ) ) + vec2<f32>( 0.31, 0.17 ) ) );
														nodeVar256 = mix( ( ( ( nodeUniform5.value[ i32( floor( ( nodeConst79.y + 0.5 ) ) ) ].xyz * vec3<f32>( ( ( ( nodeConst70 * 0.36 ) + 0.8 ) * mix( 1.0, ( ( nodeVar8.x * 0.5 ) + 0.75 ), nodeConst9 ) ) ) ) * mix( vec3<f32>( 1.0, 1.0, 1.0 ), vec3<f32>( 1.12, 1.06, 0.96 ), ( step( 0.88, nodeConst76 ) * nodeConst69 ) ) ) * vec3<f32>( ( ( nodeConst75 * 0.22 ) + 1.0 ) ) ), ( nodeUniform5.value[ i32( floor( ( nodeConst79.y + 0.5 ) ) ) ].xyz * vec3<f32>( 0.36, 0.37, 0.31 ) ), max( ( nodeConst74 * 0.9 ), ( ( ( ( smoothstep( 0.03, 0.0, abs( ( ( ( nodeVar4.y * 0.6 ) + ( nodeVar8.y * 0.4 ) ) - 0.5 ) ) ) * step( nodeConst76, 0.22 ) ) * nodeConst69 ) * nodeConst9 ) * 0.7 ) ) );

													} else {


														if ( ( nodeConst3 == 16.0 ) ) {

															let nodeConst79 = ( nodeVarying10 * vec4<f32>( 255.0 ) );

															if ( nodeConst6 ) {

																nodeVar260 = v_positionWorld.xz;

															} else {


																if ( ( nodeConst5.x > nodeConst5.z ) ) {

																	nodeVar261 = v_positionWorld.z;

																} else {

																	nodeVar261 = v_positionWorld.x;

																}

																nodeVar260 = vec2<f32>( nodeVar261, v_positionWorld.y );

															}

															let nodeConst269 = floor( ( nodeVar260.y / 1.2 ) );
															let nodeConst270 = vec2<f32>( ( ( nodeVar260.x / 2.4 ) + ( tsl_mod_float( nodeConst269, 2.0 ) * 0.5 ) ), ( nodeVar260.y / 1.2 ) );
															let nodeConst81 = floor( ( nodeConst79.w + 0.5 ) );
															let nodeConst271 = fn5( u32( ( ( ( ( floor( nodeConst270.x ) * 7.0 ) + ( nodeConst269 * 113.0 ) ) + nodeConst81 ) + 8200.0 ) ) );

															if ( nodeConst6 ) {

																nodeVar262 = 17.0;

															} else {

																nodeVar262 = 0.0;

															}

															let nodeConst272 = fn5( u32( ( ( ( ( floor( ( nodeVar260.y / 3.6 ) ) * 31.0 ) + nodeConst81 ) + ( floor( ( nodeVar260.x / 9.6 ) ) * nodeVar262 ) ) + 8800.0 ) ) );
															let nodeConst273 = fract( ( fn5( u32( ( ( nodeConst81 * 19.0 ) + 6100.0 ) ) ) * 5.0 ) );

															if ( ( ( nodeConst273 * 3.0 ) > 2.0 ) ) {

																nodeVar263 = vec3<f32>( 0.42, 0.33, 0.15 );

															} else {


																if ( ( ( nodeConst273 * 3.0 ) > 1.0 ) ) {

																	nodeVar264 = vec3<f32>( 0.2, 0.36, 0.3 );

																} else {

																	nodeVar264 = vec3<f32>( 0.4, 0.15, 0.09 );

																}

																nodeVar263 = nodeVar264;

															}


															if ( nodeConst6 ) {

																nodeVar265 = 0.0;

															} else {

																nodeVar265 = 1.0;

															}

															let nodeConst9 = smoothstep( 45.0, 6.0, length( ( v_positionWorld - render.cameraPosition ) ) );
															let nodeConst7 = vec2<f32>( ( ( nodeVar260.x * 0.81 ) - ( nodeVar260.y * 0.59 ) ), ( ( nodeVar260.x * 0.59 ) + ( nodeVar260.y * 0.81 ) ) );
															nodeVar3 = textureSample( nodeUniform0, nodeUniform0_sampler, ( nodeConst7 * vec2<f32>( 0.021 ) ) );
															nodeVar4 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 0.13 ) ) + vec2<f32>( 0.31, 0.17 ) ) );
															nodeVar8 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 0.37 ) ) + vec2<f32>( 0.53, 0.29 ) ) );
															nodeVar9 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 1.9 ) ) + vec2<f32>( 0.17, 0.71 ) ) );
															let nodeConst10 = smoothstep( 18.0, 4.0, length( ( v_positionWorld - render.cameraPosition ) ) );
															let nodeConst100 = smoothstep( mix( 0.5, 0.545, nodeConst9 ), mix( 0.6, 0.555, nodeConst9 ), ( ( ( nodeVar3.y * 0.7 ) + ( nodeVar4.y * 0.3 ) ) + ( ( ( ( nodeVar8.x - 0.5 ) * nodeConst9 ) + ( ( ( nodeVar9.x - 0.5 ) * nodeConst10 ) * 0.8 ) ) * 0.16 ) ) );
															let nodeConst11 = smoothstep( 0.4, 0.68, ( ( ( nodeVar3.x * 0.6 ) + ( nodeVar4.x * 0.4 ) ) + ( ( ( ( nodeVar8.y - 0.5 ) * nodeConst9 ) + ( ( nodeVar9.x - 0.5 ) * nodeConst10 ) ) * 0.2 ) ) );
															let nodeConst274 = ( ( ( ( ( step( 0.62, fract( ( fn5( u32( ( ( nodeConst81 * 19.0 ) + 6100.0 ) ) ) * 11.0 ) ) ) * smoothstep( 120.0, 300.0, v_positionWorld.y ) ) * nodeVar265 ) * ( 1.0 - nodeConst100 ) ) * ( 1.0 - ( nodeConst11 * 0.5 ) ) ) * 0.6 );
															let nodeConst275 = fwidth( nodeConst270.x );
															let nodeConst276 = fwidth( nodeConst270.y );
															let nodeConst277 = ( 1.0 - ( nodeConst274 / 0.6 ) );

															if ( nodeConst6 ) {

																nodeVar266 = 0.0;

															} else {

																nodeVar266 = smoothstep( 0.45, 0.7, ( fwidth( v_positionWorld.y ) / max( fwidth( nodeVarying7 ), 0.000001 ) ) );

															}

															let nodeConst278 = ( fract( nodeConst270 ) - vec2<f32>( 0.5 ) );
															let nodeConst279 = fwidth( nodeConst270.x );
															let nodeConst280 = ( abs( nodeConst278.x ) * 2.4 );

															if ( nodeConst6 ) {

																nodeVar267 = 0.0;

															} else {

																nodeVar267 = 1.0;

															}

															nodeVar259 = mix( mix( ( ( mix( ( nodeUniform5.value[ i32( floor( ( nodeConst79.y + 0.5 ) ) ) ].xyz * vec3<f32>( ( ( ( nodeConst271 * 0.16 ) + ( nodeConst272 * 0.3 ) ) + 0.78 ) ) ), ( nodeVar263 * vec3<f32>( ( ( nodeConst272 * 0.3 ) + 0.85 ) ) ), nodeConst274 ) * vec3<f32>( ( 1.0 - ( ( ( max( mix( ( 1.0 - smoothstep( 0.006, ( nodeConst275 + 0.006 ), abs( ( fract( nodeConst270.x ) - 0.5 ) ) ) ), 0.012, smoothstep( 0.25, 0.8, nodeConst275 ) ), mix( ( 1.0 - smoothstep( 0.012, ( nodeConst276 + 0.012 ), abs( ( fract( nodeConst270.y ) - 0.5 ) ) ) ), 0.024, smoothstep( 0.25, 0.8, nodeConst276 ) ) ) * 0.34 ) * nodeConst277 ) * nodeVar266 ) ) ) ) * vec3<f32>( ( 1.0 - ( ( ( ( smoothstep( 0.055, 0.035, length( vec2<f32>( ( ( abs( nodeConst278.x ) - 0.32 ) * 2.4 ), ( ( abs( nodeConst278.y ) - 0.27 ) * 1.2 ) ) ) ) * smoothstep( 0.06, 0.015, nodeConst279 ) ) * 0.6 ) * nodeConst277 ) * nodeVar266 ) ) ) ), vec3<f32>( 0.2, 0.085, 0.035 ), ( ( ( ( ( ( ( smoothstep( ( 0.755 - 0.02 ), ( 0.755 + 0.02 ), nodeConst280 ) * ( 1.0 - smoothstep( ( 0.78 - 0.02 ), ( 0.78 + 0.02 ), nodeConst280 ) ) ) * step( 0.62, nodeConst271 ) ) * smoothstep( 0.06, 0.015, nodeConst279 ) ) * nodeVar267 ) * nodeConst277 ) * nodeVar266 ) * ( ( nodeConst10 * 0.15 ) + 0.4 ) ) ), mix( ( nodeUniform5.value[ i32( floor( ( nodeConst79.y + 0.5 ) ) ) ].xyz * vec3<f32>( ( ( nodeConst11 * -0.35 ) + 1.02 ) ) ), mix( vec3<f32>( 0.1, 0.035, 0.018 ), vec3<f32>( 0.24, 0.1, 0.045 ), nodeConst11 ), ( smoothstep( 0.35, 0.75, ( ( nodeConst100 * 0.75 ) + ( nodeConst11 * 0.45 ) ) ) * ( ( nodeConst10 * 0.25 ) + 0.6 ) ) ), step( 1.6, ( nodeUniform5.value[ i32( floor( ( nodeConst79.y + 0.5 ) ) ) ].xyz.x / max( nodeUniform5.value[ i32( floor( ( nodeConst79.y + 0.5 ) ) ) ].xyz.y, 0.001 ) ) ) );

														} else {

															let nodeConst79 = ( nodeVarying10 * vec4<f32>( 255.0 ) );
															nodeVar259 = nodeUniform5.value[ i32( floor( ( nodeConst79.y + 0.5 ) ) ) ].xyz;

														}

														nodeVar256 = nodeVar259;

													}

													nodeVar253 = nodeVar256;

												}

												nodeVar250 = nodeVar253;

											}

											nodeVar248 = nodeVar250;

										}

										nodeVar247 = nodeVar248;

									}

									nodeVar245 = nodeVar247;

								}

								nodeVar161 = nodeVar245;

							}

							nodeVar118 = nodeVar161;

						}

						nodeVar117 = nodeVar118;

					} else {


						if ( nodeConst188 ) {

							let nodeConst79 = ( nodeVarying10 * vec4<f32>( 255.0 ) );
							nodeVar119 = vec4<f32>( ( nodeUniform5.value[ i32( floor( ( nodeConst79.y + 0.5 ) ) ) ].xyz * vec3<f32>( 0.45 ) ), 0.0 );
							normalWorldGeometry = normalize( v_normalWorldGeometry );
							let nodeConst5 = abs( normalWorldGeometry );
							let nodeConst6 = ( nodeConst5.y > 0.6 );
							let nodeConst189 = floor( ( nodeConst79.w / 4.0 ) );

							if ( ( ( ( ( nodeConst3 == 24.0 ) && ( ! nodeConst6 ) ) && ( nodeConst189 > 0.5 ) ) && ( nodeConst189 < 31.5 ) ) ) {

								nodeVar269 = 1.0;

							} else {

								nodeVar269 = 0.0;

							}

							let nodeConst190 = floor( ( nodeConst79.z / 4.0 ) );
							let nodeConst191 = ( ( ( nodeConst79.z - ( nodeConst190 * 4.0 ) ) - 1.0 ) * 0.5 );
							let nodeConst192 = ( nodeConst189 > 31.5 );

							if ( nodeConst192 ) {

								nodeVar270 = 32.0;

							} else {

								nodeVar270 = 0.0;

							}

							let nodeConst193 = max( ( ( nodeConst189 - nodeVar270 ) / 6.0 ), 1.0 );
							let nodeConst194 = ( nodeConst193 * 3.4 );
							let nodeConst195 = max( floor( ( ( nodeConst194 / 2.7 ) + 0.5 ) ), 1.0 );
							let nodeConst196 = ( clamp( nodeConst191, 0.0, 0.9999 ) * nodeConst195 );
							let nodeConst197 = ( nodeConst194 / nodeConst195 );
							let nodeConst198 = ( fract( nodeConst196 ) * nodeConst197 );
							let nodeConst199 = ( ( ( nodeConst79.w - ( nodeConst189 * 4.0 ) ) - 1.0 ) * 0.5 );
							let nodeConst200 = ( nodeConst199 * 3.4 );

							if ( ( ( nodeVar269 * ( ( step( 0.11, nodeConst198 ) * step( nodeConst198, ( nodeConst197 - 0.11 ) ) ) * step( nodeConst200, 2.85 ) ) ) > 0.5 ) ) {

								let nodeConst201 = ( ( ( nodeConst190 * 11.0 ) + ( floor( nodeConst196 ) * 3.0 ) ) + tsl_mod_float( nodeConst190, 7.0 ) );

								if ( ( fn5( u32( ( nodeConst201 + 4.0 ) ) ) > 0.25 ) ) {

									let nodeConst202 = fn5( u32( ( nodeConst201 + 9.0 ) ) );

									if ( ( nodeConst202 < 0.3 ) ) {

										nodeVar271 = vec3<f32>( 0.13, 0.17, 0.145 );

									} else {


										if ( ( nodeConst202 < 0.5 ) ) {

											nodeVar272 = vec3<f32>( 0.22, 0.1, 0.065 );

										} else {


											if ( ( nodeConst202 < 0.72 ) ) {

												nodeVar273 = vec3<f32>( 0.12, 0.15, 0.185 );

											} else {

												nodeVar273 = vec3<f32>( 0.25, 0.245, 0.225 );

											}

											nodeVar272 = nodeVar273;

										}

										nodeVar271 = nodeVar272;

									}


									if ( nodeConst6 ) {

										nodeVar274 = v_positionWorld.xz;

									} else {


										if ( ( nodeConst5.x > nodeConst5.z ) ) {

											nodeVar275 = v_positionWorld.z;

										} else {

											nodeVar275 = v_positionWorld.x;

										}

										nodeVar274 = vec2<f32>( nodeVar275, v_positionWorld.y );

									}

									let nodeConst7 = vec2<f32>( ( ( nodeVar274.x * 0.81 ) - ( nodeVar274.y * 0.59 ) ), ( ( nodeVar274.x * 0.59 ) + ( nodeVar274.y * 0.81 ) ) );
									nodeVar4 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 0.13 ) ) + vec2<f32>( 0.31, 0.17 ) ) );
									nodeVar3 = textureSample( nodeUniform0, nodeUniform0_sampler, ( nodeConst7 * vec2<f32>( 0.021 ) ) );
									let nodeConst203 = ( ( nodeVar4.x * 0.6 ) + ( nodeVar3.y * 0.4 ) );
									let nodeConst204 = smoothstep( 0.35, 0.75, ( ( nodeConst203 * 0.75 ) + ( smoothstep( 0.9, 0.05, nodeConst200 ) * 0.45 ) ) );

									if ( nodeConst188 ) {

										let nodeConst205 = ( ( ( nodeConst198 - ( nodeConst197 * 0.5 ) ) / 0.5 ) + 1.0 );
										let nodeConst206 = floor( ( fn5( u32( ( ( ( nodeConst201 * 5.0 ) + ( floor( nodeConst205 ) * 3.0 ) ) + 200.0 ) ) ) * 7.99 ) );
										let nodeConst207 = ( ( ( nodeConst200 - 1.55 ) / 0.5 ) + 0.5 );
										nodeVar276 = vec2<f32>( ( ( tsl_mod_float( nodeConst206, 4.0 ) + fract( nodeConst205 ) ) / 4.0 ), ( 1.0 - ( ( ( floor( ( nodeConst206 / 4.0 ) ) + 8.0 ) + ( 1.0 - nodeConst207 ) ) / 10.0 ) ) );

									} else {


										if ( ( nodeConst193 < 1.45 ) ) {

											nodeVar277 = 1.0;

										} else {


											if ( ( nodeConst193 < 2.4 ) ) {

												nodeVar278 = 2.0;

											} else {

												nodeVar278 = 4.0;

											}

											nodeVar277 = nodeVar278;

										}


										if ( nodeConst192 ) {

											nodeVar279 = ( 1.0 - nodeConst199 );

										} else {

											nodeVar279 = nodeConst191;

										}

										let nodeConst208 = ( clamp( nodeVar279, 0.0, 0.999 ) * nodeVar277 );
										let nodeConst209 = floor( nodeConst208 );

										if ( nodeConst192 ) {

											let nodeConst210 = ( nodeConst193 / nodeVar277 );
											let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
											nodeVar280 = ( ( ( nodeConst191 - 0.5 ) / nodeConst211 ) + 0.5 );

										} else {

											let nodeConst210 = ( nodeConst193 / nodeVar277 );
											let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
											let nodeConst212 = ( ( ( ( fract( nodeConst208 ) - 0.5 ) * nodeConst210 ) / nodeConst211 ) + 0.5 );
											nodeVar280 = nodeConst212;

										}


										if ( nodeConst192 ) {

											let nodeConst210 = ( nodeConst193 / nodeVar277 );
											let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
											let nodeConst212 = ( ( ( ( fract( nodeConst208 ) - 0.5 ) * nodeConst210 ) / nodeConst211 ) + 0.5 );
											nodeVar281 = ( 1.0 - nodeConst212 );

										} else {

											let nodeConst210 = ( nodeConst193 / nodeVar277 );
											let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
											nodeVar281 = ( ( ( nodeConst199 - 0.5 ) / nodeConst211 ) + 0.5 );

										}

										nodeVar276 = vec2<f32>( ( ( ( ( 4.0 - nodeVar277 ) + nodeConst209 ) + nodeVar280 ) / 4.0 ), ( 1.0 - ( ( tsl_mod_float( nodeConst190, 8.0 ) + ( 1.0 - nodeVar281 ) ) / 10.0 ) ) );

									}

									nodeVar133 = textureSample( nodeUniform6, nodeUniform6_sampler, nodeVar276 );

									if ( nodeConst188 ) {

										let nodeConst205 = ( ( ( nodeConst198 - ( nodeConst197 * 0.5 ) ) / 0.5 ) + 1.0 );
										let nodeConst207 = ( ( ( nodeConst200 - 1.55 ) / 0.5 ) + 0.5 );
										nodeVar282 = ( ( ( ( step( 0.0, nodeConst205 ) * step( nodeConst205, 1.999 ) ) * step( abs( ( fract( nodeConst205 ) - 0.5 ) ), 0.44 ) ) * step( 0.0, nodeConst207 ) ) * step( nodeConst207, 1.0 ) );

									} else {


										if ( nodeConst192 ) {


											if ( ( nodeConst193 < 1.45 ) ) {

												nodeVar284 = 1.0;

											} else {


												if ( ( nodeConst193 < 2.4 ) ) {

													nodeVar285 = 2.0;

												} else {

													nodeVar285 = 4.0;

												}

												nodeVar284 = nodeVar285;

											}

											let nodeConst210 = ( nodeConst193 / nodeVar284 );
											let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
											nodeVar283 = ( ( ( nodeConst191 - 0.5 ) / nodeConst211 ) + 0.5 );

										} else {


											if ( nodeConst192 ) {

												nodeVar286 = ( 1.0 - nodeConst199 );

											} else {

												nodeVar286 = nodeConst191;

											}


											if ( ( nodeConst193 < 1.45 ) ) {

												nodeVar287 = 1.0;

											} else {


												if ( ( nodeConst193 < 2.4 ) ) {

													nodeVar288 = 2.0;

												} else {

													nodeVar288 = 4.0;

												}

												nodeVar287 = nodeVar288;

											}

											let nodeConst208 = ( clamp( nodeVar286, 0.0, 0.999 ) * nodeVar287 );
											let nodeConst210 = ( nodeConst193 / nodeVar287 );
											let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
											let nodeConst212 = ( ( ( ( fract( nodeConst208 ) - 0.5 ) * nodeConst210 ) / nodeConst211 ) + 0.5 );
											nodeVar283 = nodeConst212;

										}


										if ( nodeConst192 ) {


											if ( nodeConst192 ) {

												nodeVar290 = ( 1.0 - nodeConst199 );

											} else {

												nodeVar290 = nodeConst191;

											}


											if ( ( nodeConst193 < 1.45 ) ) {

												nodeVar291 = 1.0;

											} else {


												if ( ( nodeConst193 < 2.4 ) ) {

													nodeVar292 = 2.0;

												} else {

													nodeVar292 = 4.0;

												}

												nodeVar291 = nodeVar292;

											}

											let nodeConst208 = ( clamp( nodeVar290, 0.0, 0.999 ) * nodeVar291 );
											let nodeConst210 = ( nodeConst193 / nodeVar291 );
											let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
											let nodeConst212 = ( ( ( ( fract( nodeConst208 ) - 0.5 ) * nodeConst210 ) / nodeConst211 ) + 0.5 );
											nodeVar289 = ( 1.0 - nodeConst212 );

										} else {


											if ( ( nodeConst193 < 1.45 ) ) {

												nodeVar293 = 1.0;

											} else {


												if ( ( nodeConst193 < 2.4 ) ) {

													nodeVar294 = 2.0;

												} else {

													nodeVar294 = 4.0;

												}

												nodeVar293 = nodeVar294;

											}

											let nodeConst210 = ( nodeConst193 / nodeVar293 );
											let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
											nodeVar289 = ( ( ( nodeConst199 - 0.5 ) / nodeConst211 ) + 0.5 );

										}

										nodeVar282 = ( ( ( ( step( 0.0, nodeVar283 ) * step( nodeVar283, 1.0 ) ) * step( 0.0, nodeVar289 ) ) * step( nodeVar289, 1.0 ) ) * step( 0.5, nodeConst189 ) );

									}

									let nodeConst213 = ( nodeVar133.x * nodeVar282 );
									let nodeConst214 = fract( ( nodeConst200 / 0.115 ) );

									if ( ( nodeConst5.x > nodeConst5.z ) ) {

										nodeVar295 = v_positionWorld.z;

									} else {

										nodeVar295 = v_positionWorld.x;

									}

									let nodeConst215 = smoothstep( 0.09, 0.025, max( fwidth( nodeVar295 ), fwidth( v_positionWorld.y ) ) );
									nodeVar8 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 0.37 ) ) + vec2<f32>( 0.53, 0.29 ) ) );
									let nodeConst9 = smoothstep( 45.0, 6.0, length( ( v_positionWorld - render.cameraPosition ) ) );
									nodeVar9 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 1.9 ) ) + vec2<f32>( 0.17, 0.71 ) ) );
									let nodeConst10 = smoothstep( 18.0, 4.0, length( ( v_positionWorld - render.cameraPosition ) ) );
									let nodeConst11 = smoothstep( 0.4, 0.68, ( ( ( nodeVar3.x * 0.6 ) + ( nodeVar4.x * 0.4 ) ) + ( ( ( ( nodeVar8.y - 0.5 ) * nodeConst9 ) + ( ( nodeVar9.x - 0.5 ) * nodeConst10 ) ) * 0.2 ) ) );
									nodeVar119 = vec4<f32>( ( mix( ( mix( mix( nodeVar271, mix( vec3<f32>( 0.15, 0.06, 0.028 ), vec3<f32>( 0.24, 0.11, 0.045 ), nodeConst203 ), ( nodeConst204 * 0.85 ) ), vec3<f32>( 0.42, 0.39, 0.31 ), ( ( nodeConst213 * 0.75 ) * ( 1.0 - ( nodeConst204 * 0.8 ) ) ) ) * vec3<f32>( mix( 0.86, mix( 0.55, 1.12, ( smoothstep( 0.05, 0.5, nodeConst214 ) * smoothstep( 1.0, 0.8, nodeConst214 ) ) ), nodeConst215 ) ) ), vec3<f32>( 0.05, 0.048, 0.045 ), step( nodeConst200, 0.13 ) ) * vec3<f32>( ( 1.0 - ( nodeConst11 * 0.45 ) ) ) ), 0.0 );
									

								} else {

									let nodeConst216 = ( fn5( u32( ( nodeConst201 + 12.0 ) ) ) + 2.1 );
									let nodeConst217 = normalize( ( v_positionWorld - render.cameraPosition ) );
									let nodeConst218 = max( ( - dot( nodeConst217, normalWorldGeometry ) ), 0.06 );
									let nodeConst219 = ( nodeConst216 / nodeConst218 );
									let nodeConst220 = dot( nodeConst217, vec3<f32>( normalWorldGeometry.z, 0.0, ( - normalWorldGeometry.x ) ) );

									if ( ( nodeConst220 > 0.0 ) ) {

										nodeVar297 = ( ( nodeConst197 - 0.11 ) - nodeConst198 );

									} else {

										nodeVar297 = ( nodeConst198 - 0.11 );

									}

									let nodeConst221 = ( nodeVar297 / max( abs( nodeConst220 ), 0.001 ) );

									if ( ( nodeConst217.y > 0.0 ) ) {

										nodeVar298 = ( 2.85 - nodeConst200 );

									} else {

										nodeVar298 = nodeConst200;

									}

									let nodeConst222 = ( nodeVar298 / max( abs( nodeConst217.y ), 0.001 ) );

									if ( ( nodeConst219 < min( nodeConst221, nodeConst222 ) ) ) {

										let nodeConst223 = min( nodeConst219, min( nodeConst221, nodeConst222 ) );
										let nodeConst224 = vec3<f32>( ( nodeConst198 + ( nodeConst220 * nodeConst223 ) ), ( nodeConst200 + ( nodeConst217.y * nodeConst223 ) ), ( nodeConst218 * nodeConst223 ) );
										let nodeConst225 = ( nodeConst224.y / 0.42 );
										let nodeConst226 = ( fract( nodeConst225 ) - 0.1 );
										let nodeConst227 = floor( nodeConst225 );
										let nodeConst228 = ( ( nodeConst224.x / 0.17 ) + ( fn5( u32( ( nodeConst227 + nodeConst201 ) ) ) * 3.0 ) );
										let nodeConst229 = fn5( u32( ( ( ( floor( ( nodeConst228 / 3.4 ) ) + ( nodeConst227 * 57.0 ) ) + ( nodeConst201 * 7.0 ) ) + 1000.0 ) ) );
										let nodeConst230 = fn5( u32( ( nodeConst229 * 977.0 ) ) );

										if ( ( nodeConst230 < 0.4 ) ) {

											nodeVar299 = vec3<f32>( 0.34, 0.09, 0.05 );

										} else {


											if ( ( nodeConst230 < 0.55 ) ) {

												nodeVar300 = vec3<f32>( 0.4, 0.27, 0.08 );

											} else {


												if ( ( nodeConst230 < 0.72 ) ) {

													nodeVar301 = vec3<f32>( 0.12, 0.2, 0.12 );

												} else {


													if ( ( nodeConst230 < 0.88 ) ) {

														nodeVar302 = vec3<f32>( 0.42, 0.36, 0.25 );

													} else {

														nodeVar302 = vec3<f32>( 0.1, 0.17, 0.22 );

													}

													nodeVar301 = nodeVar302;

												}

												nodeVar300 = nodeVar301;

											}

											nodeVar299 = nodeVar300;

										}

										let nodeConst231 = abs( ( fract( nodeConst228 ) - 0.5 ) );

										if ( ( nodeConst5.x > nodeConst5.z ) ) {

											nodeVar303 = v_positionWorld.z;

										} else {

											nodeVar303 = v_positionWorld.x;

										}

										let nodeConst215 = smoothstep( 0.09, 0.025, max( fwidth( nodeVar303 ), fwidth( v_positionWorld.y ) ) );
										nodeVar296 = mix( vec3<f32>( 0.14, 0.095, 0.06 ), mix( mix( ( vec3<f32>( 0.1, 0.068, 0.042 ) * vec3<f32>( ( ( smoothstep( 0.9, 0.2, nodeConst226 ) * 0.7 ) + 0.45 ) ) ), ( ( nodeVar299 * vec3<f32>( 0.75 ) ) * vec3<f32>( ( ( nodeConst231 * -1.1 ) + 1.15 ) ) ), ( ( ( ( ( step( 0.0, nodeConst226 ) * step( nodeConst226, ( ( ( nodeConst229 * 0.4 ) + 0.34 ) - ( ( ( nodeConst231 * nodeConst231 ) * nodeConst231 ) * 1.6 ) ) ) ) * step( nodeConst231, ( ( nodeConst229 * 0.12 ) + 0.32 ) ) ) * step( 0.2, nodeConst230 ) ) * step( 0.07, fn5( u32( ( ( floor( nodeConst228 ) + ( nodeConst227 * 31.0 ) ) + nodeConst201 ) ) ) ) ) * step( 0.5, nodeConst227 ) ) ), vec3<f32>( 0.17, 0.1, 0.05 ), step( nodeConst226, 0.0 ) ), nodeConst215 );

									} else {


										if ( ( nodeConst221 < nodeConst222 ) ) {

											nodeVar304 = vec3<f32>( 0.2, 0.17, 0.125 );

										} else {


											if ( ( nodeConst217.y > 0.0 ) ) {

												nodeVar305 = vec3<f32>( 0.11, 0.095, 0.075 );

											} else {

												nodeVar305 = vec3<f32>( 0.13, 0.105, 0.085 );

											}

											nodeVar304 = nodeVar305;

										}

										nodeVar296 = nodeVar304;

									}

									nodeVar158 = nodeVar296;
									let nodeConst223 = min( nodeConst219, min( nodeConst221, nodeConst222 ) );
									let nodeConst224 = vec3<f32>( ( nodeConst198 + ( nodeConst220 * nodeConst223 ) ), ( nodeConst200 + ( nodeConst217.y * nodeConst223 ) ), ( nodeConst218 * nodeConst223 ) );
									let nodeConst232 = vec3<f32>( ( nodeConst197 * ( ( fn5( u32( ( nodeConst201 + 15.0 ) ) ) * 0.4 ) + 0.3 ) ), 2.3, ( nodeConst216 * 0.55 ) );
									let nodeConst233 = ( nodeConst224 - nodeConst232 );
									let nodeConst234 = dot( nodeConst233, nodeConst233 );
									nodeVar159 = ( 1.5 / ( ( ( ( nodeConst234 * nodeConst234 ) * 0.55 ) + nodeConst234 ) + 0.4 ) );
									let nodeConst235 = ( ( ( fn5( u32( ( nodeConst201 + 21.0 ) ) ) * 0.4 ) + 0.85 ) / nodeConst218 );
									let nodeConst236 = abs( ( ( nodeConst198 + ( nodeConst220 * nodeConst235 ) ) - ( nodeConst197 * ( ( fn5( u32( ( nodeConst201 + 22.0 ) ) ) * 0.45 ) + 0.2 ) ) ) );
									let nodeConst237 = ( nodeConst236 / 0.1 );
									let nodeConst238 = ( nodeConst200 + ( nodeConst217.y * nodeConst235 ) );
									let nodeConst239 = ( ( nodeConst238 - 1.58 ) / 0.135 );
									let nodeConst240 = ( ( max( step( ( ( nodeConst237 * nodeConst237 ) + ( nodeConst239 * nodeConst239 ) ), 1.0 ), step( nodeConst236, ( mix( 0.17, 0.23, smoothstep( 0.9, 1.3, nodeConst238 ) ) * smoothstep( 1.47, 1.36, nodeConst238 ) ) ) ) * step( nodeConst235, nodeConst223 ) ) * step( 0.25, fn5( u32( ( nodeConst201 + 23.0 ) ) ) ) );
									nodeVar158 = mix( nodeVar158, vec3<f32>( 0.07, 0.06, 0.06 ), nodeConst240 );
									nodeVar159 = mix( nodeVar159, 0.45, nodeConst240 );
									let nodeConst241 = ( 0.35 / nodeConst218 );
									let nodeConst242 = ( nodeConst200 + ( nodeConst217.y * nodeConst241 ) );
									let nodeConst243 = step( 0.8500000000000001, nodeConst242 );
									let nodeConst244 = ( ( step( nodeConst242, 0.92 ) * step( ( nodeConst198 + ( nodeConst220 * nodeConst241 ) ), ( nodeConst197 - 1.0 ) ) ) * step( nodeConst241, nodeConst223 ) );
									nodeVar158 = mix( nodeVar158, mix( vec3<f32>( 0.11, 0.06, 0.035 ), vec3<f32>( 0.3, 0.24, 0.17 ), nodeConst243 ), nodeConst244 );
									nodeVar159 = mix( nodeVar159, mix( 0.16, 1.0, nodeConst243 ), nodeConst244 );
									let nodeConst245 = ( nodeConst232.z / nodeConst218 );
									let nodeConst246 = ( ( nodeConst198 + ( nodeConst220 * nodeConst245 ) ) - nodeConst232.x );
									let nodeConst247 = ( ( nodeConst200 + ( nodeConst217.y * nodeConst245 ) ) - nodeConst232.y );
									let nodeConst248 = ( step( ( ( nodeConst246 * nodeConst246 ) + ( nodeConst247 * nodeConst247 ) ), 0.006 ) * step( nodeConst245, nodeConst223 ) );
									nodeVar119 = vec4<f32>( mix( nodeVar158, vec3<f32>( 1.0, 1.0, 1.0 ), nodeConst248 ), max( mix( nodeVar159, 4.0, nodeConst248 ), 0.02 ) );
									

								}

								

							}


							if ( ( nodeVar119.w > 0.0 ) ) {

								nodeVar306 = 0.25;

							} else {

								nodeVar306 = 1.0;

							}

							nodeVar268 = ( nodeVar119.xyz * vec3<f32>( nodeVar306 ) );

						} else {


							if ( ( nodeConst3 == 20.0 ) ) {

								let nodeConst79 = ( nodeVarying10 * vec4<f32>( 255.0 ) );
								let nodeConst190 = floor( ( nodeConst79.z / 4.0 ) );
								let nodeConst189 = floor( ( nodeConst79.w / 4.0 ) );
								let nodeConst249 = fn5( u32( ( ( nodeConst190 * 17.0 ) + nodeConst189 ) ) );
								let nodeConst250 = step( nodeConst249, 0.42 );

								if ( ( nodeConst250 > 0.5 ) ) {

									let nodeConst251 = fn5( u32( ( ( ( nodeConst190 * 3.0 ) + ( nodeConst189 * 7.0 ) ) + 40.0 ) ) );

									if ( ( nodeConst251 < 0.3 ) ) {

										nodeVar309 = vec3<f32>( 1.0, 0.36, 0.08 );

									} else {


										if ( ( nodeConst251 < 0.5 ) ) {

											nodeVar310 = vec3<f32>( 1.0, 0.1, 0.05 );

										} else {


											if ( ( nodeConst251 < 0.62 ) ) {

												nodeVar311 = vec3<f32>( 0.16, 0.8, 0.62 );

											} else {

												nodeVar311 = nodeUniform5.value[ i32( floor( ( nodeConst79.y + 0.5 ) ) ) ].xyz;

											}

											nodeVar310 = nodeVar311;

										}

										nodeVar309 = nodeVar310;

									}


									if ( nodeConst188 ) {

										let nodeConst191 = ( ( ( nodeConst79.z - ( nodeConst190 * 4.0 ) ) - 1.0 ) * 0.5 );
										let nodeConst192 = ( nodeConst189 > 31.5 );

										if ( nodeConst192 ) {

											nodeVar313 = 32.0;

										} else {

											nodeVar313 = 0.0;

										}

										let nodeConst193 = max( ( ( nodeConst189 - nodeVar313 ) / 6.0 ), 1.0 );
										let nodeConst194 = ( nodeConst193 * 3.4 );
										let nodeConst195 = max( floor( ( ( nodeConst194 / 2.7 ) + 0.5 ) ), 1.0 );
										let nodeConst196 = ( clamp( nodeConst191, 0.0, 0.9999 ) * nodeConst195 );
										let nodeConst201 = ( ( ( nodeConst190 * 11.0 ) + ( floor( nodeConst196 ) * 3.0 ) ) + tsl_mod_float( nodeConst190, 7.0 ) );
										let nodeConst197 = ( nodeConst194 / nodeConst195 );
										let nodeConst198 = ( fract( nodeConst196 ) * nodeConst197 );
										let nodeConst205 = ( ( ( nodeConst198 - ( nodeConst197 * 0.5 ) ) / 0.5 ) + 1.0 );
										let nodeConst206 = floor( ( fn5( u32( ( ( ( nodeConst201 * 5.0 ) + ( floor( nodeConst205 ) * 3.0 ) ) + 200.0 ) ) ) * 7.99 ) );
										let nodeConst199 = ( ( ( nodeConst79.w - ( nodeConst189 * 4.0 ) ) - 1.0 ) * 0.5 );
										let nodeConst200 = ( nodeConst199 * 3.4 );
										let nodeConst207 = ( ( ( nodeConst200 - 1.55 ) / 0.5 ) + 0.5 );
										nodeVar312 = vec2<f32>( ( ( tsl_mod_float( nodeConst206, 4.0 ) + fract( nodeConst205 ) ) / 4.0 ), ( 1.0 - ( ( ( floor( ( nodeConst206 / 4.0 ) ) + 8.0 ) + ( 1.0 - nodeConst207 ) ) / 10.0 ) ) );

									} else {

										let nodeConst192 = ( nodeConst189 > 31.5 );

										if ( nodeConst192 ) {

											nodeVar315 = 32.0;

										} else {

											nodeVar315 = 0.0;

										}

										let nodeConst193 = max( ( ( nodeConst189 - nodeVar315 ) / 6.0 ), 1.0 );

										if ( ( nodeConst193 < 1.45 ) ) {

											nodeVar314 = 1.0;

										} else {


											if ( ( nodeConst193 < 2.4 ) ) {

												nodeVar316 = 2.0;

											} else {

												nodeVar316 = 4.0;

											}

											nodeVar314 = nodeVar316;

										}


										if ( nodeConst192 ) {

											let nodeConst199 = ( ( ( nodeConst79.w - ( nodeConst189 * 4.0 ) ) - 1.0 ) * 0.5 );
											nodeVar317 = ( 1.0 - nodeConst199 );

										} else {

											let nodeConst191 = ( ( ( nodeConst79.z - ( nodeConst190 * 4.0 ) ) - 1.0 ) * 0.5 );
											nodeVar317 = nodeConst191;

										}

										let nodeConst208 = ( clamp( nodeVar317, 0.0, 0.999 ) * nodeVar314 );
										let nodeConst209 = floor( nodeConst208 );

										if ( nodeConst192 ) {

											let nodeConst191 = ( ( ( nodeConst79.z - ( nodeConst190 * 4.0 ) ) - 1.0 ) * 0.5 );
											let nodeConst210 = ( nodeConst193 / nodeVar314 );
											let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
											nodeVar318 = ( ( ( nodeConst191 - 0.5 ) / nodeConst211 ) + 0.5 );

										} else {

											let nodeConst210 = ( nodeConst193 / nodeVar314 );
											let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
											let nodeConst212 = ( ( ( ( fract( nodeConst208 ) - 0.5 ) * nodeConst210 ) / nodeConst211 ) + 0.5 );
											nodeVar318 = nodeConst212;

										}


										if ( nodeConst192 ) {

											let nodeConst210 = ( nodeConst193 / nodeVar314 );
											let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
											let nodeConst212 = ( ( ( ( fract( nodeConst208 ) - 0.5 ) * nodeConst210 ) / nodeConst211 ) + 0.5 );
											nodeVar319 = ( 1.0 - nodeConst212 );

										} else {

											let nodeConst199 = ( ( ( nodeConst79.w - ( nodeConst189 * 4.0 ) ) - 1.0 ) * 0.5 );
											let nodeConst210 = ( nodeConst193 / nodeVar314 );
											let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
											nodeVar319 = ( ( ( nodeConst199 - 0.5 ) / nodeConst211 ) + 0.5 );

										}

										nodeVar312 = vec2<f32>( ( ( ( ( 4.0 - nodeVar314 ) + nodeConst209 ) + nodeVar318 ) / 4.0 ), ( 1.0 - ( ( tsl_mod_float( nodeConst190, 8.0 ) + ( 1.0 - nodeVar319 ) ) / 10.0 ) ) );

									}

									nodeVar133 = textureSample( nodeUniform6, nodeUniform6_sampler, nodeVar312 );

									if ( nodeConst188 ) {

										let nodeConst191 = ( ( ( nodeConst79.z - ( nodeConst190 * 4.0 ) ) - 1.0 ) * 0.5 );
										let nodeConst192 = ( nodeConst189 > 31.5 );

										if ( nodeConst192 ) {

											nodeVar321 = 32.0;

										} else {

											nodeVar321 = 0.0;

										}

										let nodeConst193 = max( ( ( nodeConst189 - nodeVar321 ) / 6.0 ), 1.0 );
										let nodeConst194 = ( nodeConst193 * 3.4 );
										let nodeConst195 = max( floor( ( ( nodeConst194 / 2.7 ) + 0.5 ) ), 1.0 );
										let nodeConst196 = ( clamp( nodeConst191, 0.0, 0.9999 ) * nodeConst195 );
										let nodeConst197 = ( nodeConst194 / nodeConst195 );
										let nodeConst198 = ( fract( nodeConst196 ) * nodeConst197 );
										let nodeConst205 = ( ( ( nodeConst198 - ( nodeConst197 * 0.5 ) ) / 0.5 ) + 1.0 );
										let nodeConst199 = ( ( ( nodeConst79.w - ( nodeConst189 * 4.0 ) ) - 1.0 ) * 0.5 );
										let nodeConst200 = ( nodeConst199 * 3.4 );
										let nodeConst207 = ( ( ( nodeConst200 - 1.55 ) / 0.5 ) + 0.5 );
										nodeVar320 = ( ( ( ( step( 0.0, nodeConst205 ) * step( nodeConst205, 1.999 ) ) * step( abs( ( fract( nodeConst205 ) - 0.5 ) ), 0.44 ) ) * step( 0.0, nodeConst207 ) ) * step( nodeConst207, 1.0 ) );

									} else {

										let nodeConst192 = ( nodeConst189 > 31.5 );

										if ( nodeConst192 ) {

											let nodeConst191 = ( ( ( nodeConst79.z - ( nodeConst190 * 4.0 ) ) - 1.0 ) * 0.5 );

											if ( nodeConst192 ) {

												nodeVar323 = 32.0;

											} else {

												nodeVar323 = 0.0;

											}

											let nodeConst193 = max( ( ( nodeConst189 - nodeVar323 ) / 6.0 ), 1.0 );

											if ( ( nodeConst193 < 1.45 ) ) {

												nodeVar324 = 1.0;

											} else {


												if ( ( nodeConst193 < 2.4 ) ) {

													nodeVar325 = 2.0;

												} else {

													nodeVar325 = 4.0;

												}

												nodeVar324 = nodeVar325;

											}

											let nodeConst210 = ( nodeConst193 / nodeVar324 );
											let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
											nodeVar322 = ( ( ( nodeConst191 - 0.5 ) / nodeConst211 ) + 0.5 );

										} else {


											if ( nodeConst192 ) {

												let nodeConst199 = ( ( ( nodeConst79.w - ( nodeConst189 * 4.0 ) ) - 1.0 ) * 0.5 );
												nodeVar326 = ( 1.0 - nodeConst199 );

											} else {

												let nodeConst191 = ( ( ( nodeConst79.z - ( nodeConst190 * 4.0 ) ) - 1.0 ) * 0.5 );
												nodeVar326 = nodeConst191;

											}


											if ( nodeConst192 ) {

												nodeVar328 = 32.0;

											} else {

												nodeVar328 = 0.0;

											}

											let nodeConst193 = max( ( ( nodeConst189 - nodeVar328 ) / 6.0 ), 1.0 );

											if ( ( nodeConst193 < 1.45 ) ) {

												nodeVar327 = 1.0;

											} else {


												if ( ( nodeConst193 < 2.4 ) ) {

													nodeVar329 = 2.0;

												} else {

													nodeVar329 = 4.0;

												}

												nodeVar327 = nodeVar329;

											}

											let nodeConst208 = ( clamp( nodeVar326, 0.0, 0.999 ) * nodeVar327 );
											let nodeConst210 = ( nodeConst193 / nodeVar327 );
											let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
											let nodeConst212 = ( ( ( ( fract( nodeConst208 ) - 0.5 ) * nodeConst210 ) / nodeConst211 ) + 0.5 );
											nodeVar322 = nodeConst212;

										}


										if ( nodeConst192 ) {


											if ( nodeConst192 ) {

												let nodeConst199 = ( ( ( nodeConst79.w - ( nodeConst189 * 4.0 ) ) - 1.0 ) * 0.5 );
												nodeVar331 = ( 1.0 - nodeConst199 );

											} else {

												let nodeConst191 = ( ( ( nodeConst79.z - ( nodeConst190 * 4.0 ) ) - 1.0 ) * 0.5 );
												nodeVar331 = nodeConst191;

											}


											if ( nodeConst192 ) {

												nodeVar333 = 32.0;

											} else {

												nodeVar333 = 0.0;

											}

											let nodeConst193 = max( ( ( nodeConst189 - nodeVar333 ) / 6.0 ), 1.0 );

											if ( ( nodeConst193 < 1.45 ) ) {

												nodeVar332 = 1.0;

											} else {


												if ( ( nodeConst193 < 2.4 ) ) {

													nodeVar334 = 2.0;

												} else {

													nodeVar334 = 4.0;

												}

												nodeVar332 = nodeVar334;

											}

											let nodeConst208 = ( clamp( nodeVar331, 0.0, 0.999 ) * nodeVar332 );
											let nodeConst210 = ( nodeConst193 / nodeVar332 );
											let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
											let nodeConst212 = ( ( ( ( fract( nodeConst208 ) - 0.5 ) * nodeConst210 ) / nodeConst211 ) + 0.5 );
											nodeVar330 = ( 1.0 - nodeConst212 );

										} else {

											let nodeConst199 = ( ( ( nodeConst79.w - ( nodeConst189 * 4.0 ) ) - 1.0 ) * 0.5 );

											if ( nodeConst192 ) {

												nodeVar335 = 32.0;

											} else {

												nodeVar335 = 0.0;

											}

											let nodeConst193 = max( ( ( nodeConst189 - nodeVar335 ) / 6.0 ), 1.0 );

											if ( ( nodeConst193 < 1.45 ) ) {

												nodeVar336 = 1.0;

											} else {


												if ( ( nodeConst193 < 2.4 ) ) {

													nodeVar337 = 2.0;

												} else {

													nodeVar337 = 4.0;

												}

												nodeVar336 = nodeVar337;

											}

											let nodeConst210 = ( nodeConst193 / nodeVar336 );
											let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
											nodeVar330 = ( ( ( nodeConst199 - 0.5 ) / nodeConst211 ) + 0.5 );

										}

										nodeVar320 = ( ( ( ( step( 0.0, nodeVar322 ) * step( nodeVar322, 1.0 ) ) * step( 0.0, nodeVar330 ) ) * step( nodeVar330, 1.0 ) ) * step( 0.5, nodeConst189 ) );

									}

									let nodeConst213 = ( nodeVar133.x * nodeVar320 );
									nodeVar308 = mix( vec3<f32>( 0.022, 0.022, 0.026 ), ( ( nodeVar309 * vec3<f32>( 0.3 ) ) + vec3<f32>( 0.06 ) ), nodeConst213 );

								} else {

									let nodeConst252 = step( 0.8, nodeConst249 );

									if ( ( nodeConst252 > 0.5 ) ) {


										if ( nodeConst188 ) {

											let nodeConst191 = ( ( ( nodeConst79.z - ( nodeConst190 * 4.0 ) ) - 1.0 ) * 0.5 );
											let nodeConst192 = ( nodeConst189 > 31.5 );

											if ( nodeConst192 ) {

												nodeVar340 = 32.0;

											} else {

												nodeVar340 = 0.0;

											}

											let nodeConst193 = max( ( ( nodeConst189 - nodeVar340 ) / 6.0 ), 1.0 );
											let nodeConst194 = ( nodeConst193 * 3.4 );
											let nodeConst195 = max( floor( ( ( nodeConst194 / 2.7 ) + 0.5 ) ), 1.0 );
											let nodeConst196 = ( clamp( nodeConst191, 0.0, 0.9999 ) * nodeConst195 );
											let nodeConst201 = ( ( ( nodeConst190 * 11.0 ) + ( floor( nodeConst196 ) * 3.0 ) ) + tsl_mod_float( nodeConst190, 7.0 ) );
											let nodeConst197 = ( nodeConst194 / nodeConst195 );
											let nodeConst198 = ( fract( nodeConst196 ) * nodeConst197 );
											let nodeConst205 = ( ( ( nodeConst198 - ( nodeConst197 * 0.5 ) ) / 0.5 ) + 1.0 );
											let nodeConst206 = floor( ( fn5( u32( ( ( ( nodeConst201 * 5.0 ) + ( floor( nodeConst205 ) * 3.0 ) ) + 200.0 ) ) ) * 7.99 ) );
											let nodeConst199 = ( ( ( nodeConst79.w - ( nodeConst189 * 4.0 ) ) - 1.0 ) * 0.5 );
											let nodeConst200 = ( nodeConst199 * 3.4 );
											let nodeConst207 = ( ( ( nodeConst200 - 1.55 ) / 0.5 ) + 0.5 );
											nodeVar339 = vec2<f32>( ( ( tsl_mod_float( nodeConst206, 4.0 ) + fract( nodeConst205 ) ) / 4.0 ), ( 1.0 - ( ( ( floor( ( nodeConst206 / 4.0 ) ) + 8.0 ) + ( 1.0 - nodeConst207 ) ) / 10.0 ) ) );

										} else {

											let nodeConst192 = ( nodeConst189 > 31.5 );

											if ( nodeConst192 ) {

												nodeVar342 = 32.0;

											} else {

												nodeVar342 = 0.0;

											}

											let nodeConst193 = max( ( ( nodeConst189 - nodeVar342 ) / 6.0 ), 1.0 );

											if ( ( nodeConst193 < 1.45 ) ) {

												nodeVar341 = 1.0;

											} else {


												if ( ( nodeConst193 < 2.4 ) ) {

													nodeVar343 = 2.0;

												} else {

													nodeVar343 = 4.0;

												}

												nodeVar341 = nodeVar343;

											}


											if ( nodeConst192 ) {

												let nodeConst199 = ( ( ( nodeConst79.w - ( nodeConst189 * 4.0 ) ) - 1.0 ) * 0.5 );
												nodeVar344 = ( 1.0 - nodeConst199 );

											} else {

												let nodeConst191 = ( ( ( nodeConst79.z - ( nodeConst190 * 4.0 ) ) - 1.0 ) * 0.5 );
												nodeVar344 = nodeConst191;

											}

											let nodeConst208 = ( clamp( nodeVar344, 0.0, 0.999 ) * nodeVar341 );
											let nodeConst209 = floor( nodeConst208 );

											if ( nodeConst192 ) {

												let nodeConst191 = ( ( ( nodeConst79.z - ( nodeConst190 * 4.0 ) ) - 1.0 ) * 0.5 );
												let nodeConst210 = ( nodeConst193 / nodeVar341 );
												let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
												nodeVar345 = ( ( ( nodeConst191 - 0.5 ) / nodeConst211 ) + 0.5 );

											} else {

												let nodeConst210 = ( nodeConst193 / nodeVar341 );
												let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
												let nodeConst212 = ( ( ( ( fract( nodeConst208 ) - 0.5 ) * nodeConst210 ) / nodeConst211 ) + 0.5 );
												nodeVar345 = nodeConst212;

											}


											if ( nodeConst192 ) {

												let nodeConst210 = ( nodeConst193 / nodeVar341 );
												let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
												let nodeConst212 = ( ( ( ( fract( nodeConst208 ) - 0.5 ) * nodeConst210 ) / nodeConst211 ) + 0.5 );
												nodeVar346 = ( 1.0 - nodeConst212 );

											} else {

												let nodeConst199 = ( ( ( nodeConst79.w - ( nodeConst189 * 4.0 ) ) - 1.0 ) * 0.5 );
												let nodeConst210 = ( nodeConst193 / nodeVar341 );
												let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
												nodeVar346 = ( ( ( nodeConst199 - 0.5 ) / nodeConst211 ) + 0.5 );

											}

											nodeVar339 = vec2<f32>( ( ( ( ( 4.0 - nodeVar341 ) + nodeConst209 ) + nodeVar345 ) / 4.0 ), ( 1.0 - ( ( tsl_mod_float( nodeConst190, 8.0 ) + ( 1.0 - nodeVar346 ) ) / 10.0 ) ) );

										}

										nodeVar133 = textureSample( nodeUniform6, nodeUniform6_sampler, nodeVar339 );

										if ( nodeConst188 ) {

											let nodeConst191 = ( ( ( nodeConst79.z - ( nodeConst190 * 4.0 ) ) - 1.0 ) * 0.5 );
											let nodeConst192 = ( nodeConst189 > 31.5 );

											if ( nodeConst192 ) {

												nodeVar348 = 32.0;

											} else {

												nodeVar348 = 0.0;

											}

											let nodeConst193 = max( ( ( nodeConst189 - nodeVar348 ) / 6.0 ), 1.0 );
											let nodeConst194 = ( nodeConst193 * 3.4 );
											let nodeConst195 = max( floor( ( ( nodeConst194 / 2.7 ) + 0.5 ) ), 1.0 );
											let nodeConst196 = ( clamp( nodeConst191, 0.0, 0.9999 ) * nodeConst195 );
											let nodeConst197 = ( nodeConst194 / nodeConst195 );
											let nodeConst198 = ( fract( nodeConst196 ) * nodeConst197 );
											let nodeConst205 = ( ( ( nodeConst198 - ( nodeConst197 * 0.5 ) ) / 0.5 ) + 1.0 );
											let nodeConst199 = ( ( ( nodeConst79.w - ( nodeConst189 * 4.0 ) ) - 1.0 ) * 0.5 );
											let nodeConst200 = ( nodeConst199 * 3.4 );
											let nodeConst207 = ( ( ( nodeConst200 - 1.55 ) / 0.5 ) + 0.5 );
											nodeVar347 = ( ( ( ( step( 0.0, nodeConst205 ) * step( nodeConst205, 1.999 ) ) * step( abs( ( fract( nodeConst205 ) - 0.5 ) ), 0.44 ) ) * step( 0.0, nodeConst207 ) ) * step( nodeConst207, 1.0 ) );

										} else {

											let nodeConst192 = ( nodeConst189 > 31.5 );

											if ( nodeConst192 ) {

												let nodeConst191 = ( ( ( nodeConst79.z - ( nodeConst190 * 4.0 ) ) - 1.0 ) * 0.5 );

												if ( nodeConst192 ) {

													nodeVar350 = 32.0;

												} else {

													nodeVar350 = 0.0;

												}

												let nodeConst193 = max( ( ( nodeConst189 - nodeVar350 ) / 6.0 ), 1.0 );

												if ( ( nodeConst193 < 1.45 ) ) {

													nodeVar351 = 1.0;

												} else {


													if ( ( nodeConst193 < 2.4 ) ) {

														nodeVar352 = 2.0;

													} else {

														nodeVar352 = 4.0;

													}

													nodeVar351 = nodeVar352;

												}

												let nodeConst210 = ( nodeConst193 / nodeVar351 );
												let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
												nodeVar349 = ( ( ( nodeConst191 - 0.5 ) / nodeConst211 ) + 0.5 );

											} else {


												if ( nodeConst192 ) {

													let nodeConst199 = ( ( ( nodeConst79.w - ( nodeConst189 * 4.0 ) ) - 1.0 ) * 0.5 );
													nodeVar353 = ( 1.0 - nodeConst199 );

												} else {

													let nodeConst191 = ( ( ( nodeConst79.z - ( nodeConst190 * 4.0 ) ) - 1.0 ) * 0.5 );
													nodeVar353 = nodeConst191;

												}


												if ( nodeConst192 ) {

													nodeVar355 = 32.0;

												} else {

													nodeVar355 = 0.0;

												}

												let nodeConst193 = max( ( ( nodeConst189 - nodeVar355 ) / 6.0 ), 1.0 );

												if ( ( nodeConst193 < 1.45 ) ) {

													nodeVar354 = 1.0;

												} else {


													if ( ( nodeConst193 < 2.4 ) ) {

														nodeVar356 = 2.0;

													} else {

														nodeVar356 = 4.0;

													}

													nodeVar354 = nodeVar356;

												}

												let nodeConst208 = ( clamp( nodeVar353, 0.0, 0.999 ) * nodeVar354 );
												let nodeConst210 = ( nodeConst193 / nodeVar354 );
												let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
												let nodeConst212 = ( ( ( ( fract( nodeConst208 ) - 0.5 ) * nodeConst210 ) / nodeConst211 ) + 0.5 );
												nodeVar349 = nodeConst212;

											}


											if ( nodeConst192 ) {


												if ( nodeConst192 ) {

													let nodeConst199 = ( ( ( nodeConst79.w - ( nodeConst189 * 4.0 ) ) - 1.0 ) * 0.5 );
													nodeVar358 = ( 1.0 - nodeConst199 );

												} else {

													let nodeConst191 = ( ( ( nodeConst79.z - ( nodeConst190 * 4.0 ) ) - 1.0 ) * 0.5 );
													nodeVar358 = nodeConst191;

												}


												if ( nodeConst192 ) {

													nodeVar360 = 32.0;

												} else {

													nodeVar360 = 0.0;

												}

												let nodeConst193 = max( ( ( nodeConst189 - nodeVar360 ) / 6.0 ), 1.0 );

												if ( ( nodeConst193 < 1.45 ) ) {

													nodeVar359 = 1.0;

												} else {


													if ( ( nodeConst193 < 2.4 ) ) {

														nodeVar361 = 2.0;

													} else {

														nodeVar361 = 4.0;

													}

													nodeVar359 = nodeVar361;

												}

												let nodeConst208 = ( clamp( nodeVar358, 0.0, 0.999 ) * nodeVar359 );
												let nodeConst210 = ( nodeConst193 / nodeVar359 );
												let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
												let nodeConst212 = ( ( ( ( fract( nodeConst208 ) - 0.5 ) * nodeConst210 ) / nodeConst211 ) + 0.5 );
												nodeVar357 = ( 1.0 - nodeConst212 );

											} else {

												let nodeConst199 = ( ( ( nodeConst79.w - ( nodeConst189 * 4.0 ) ) - 1.0 ) * 0.5 );

												if ( nodeConst192 ) {

													nodeVar362 = 32.0;

												} else {

													nodeVar362 = 0.0;

												}

												let nodeConst193 = max( ( ( nodeConst189 - nodeVar362 ) / 6.0 ), 1.0 );

												if ( ( nodeConst193 < 1.45 ) ) {

													nodeVar363 = 1.0;

												} else {


													if ( ( nodeConst193 < 2.4 ) ) {

														nodeVar364 = 2.0;

													} else {

														nodeVar364 = 4.0;

													}

													nodeVar363 = nodeVar364;

												}

												let nodeConst210 = ( nodeConst193 / nodeVar363 );
												let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
												nodeVar357 = ( ( ( nodeConst199 - 0.5 ) / nodeConst211 ) + 0.5 );

											}

											nodeVar347 = ( ( ( ( step( 0.0, nodeVar349 ) * step( nodeVar349, 1.0 ) ) * step( 0.0, nodeVar357 ) ) * step( nodeVar357, 1.0 ) ) * step( 0.5, nodeConst189 ) );

										}

										let nodeConst213 = ( nodeVar133.x * nodeVar347 );
										nodeVar338 = mix( vec3<f32>( 0.42, 0.36, 0.25 ), vec3<f32>( 0.16, 0.02, 0.012 ), nodeConst213 );

									} else {

										let nodeConst251 = fn5( u32( ( ( ( nodeConst190 * 3.0 ) + ( nodeConst189 * 7.0 ) ) + 40.0 ) ) );

										if ( nodeConst188 ) {

											let nodeConst191 = ( ( ( nodeConst79.z - ( nodeConst190 * 4.0 ) ) - 1.0 ) * 0.5 );
											let nodeConst192 = ( nodeConst189 > 31.5 );

											if ( nodeConst192 ) {

												nodeVar366 = 32.0;

											} else {

												nodeVar366 = 0.0;

											}

											let nodeConst193 = max( ( ( nodeConst189 - nodeVar366 ) / 6.0 ), 1.0 );
											let nodeConst194 = ( nodeConst193 * 3.4 );
											let nodeConst195 = max( floor( ( ( nodeConst194 / 2.7 ) + 0.5 ) ), 1.0 );
											let nodeConst196 = ( clamp( nodeConst191, 0.0, 0.9999 ) * nodeConst195 );
											let nodeConst201 = ( ( ( nodeConst190 * 11.0 ) + ( floor( nodeConst196 ) * 3.0 ) ) + tsl_mod_float( nodeConst190, 7.0 ) );
											let nodeConst197 = ( nodeConst194 / nodeConst195 );
											let nodeConst198 = ( fract( nodeConst196 ) * nodeConst197 );
											let nodeConst205 = ( ( ( nodeConst198 - ( nodeConst197 * 0.5 ) ) / 0.5 ) + 1.0 );
											let nodeConst206 = floor( ( fn5( u32( ( ( ( nodeConst201 * 5.0 ) + ( floor( nodeConst205 ) * 3.0 ) ) + 200.0 ) ) ) * 7.99 ) );
											let nodeConst199 = ( ( ( nodeConst79.w - ( nodeConst189 * 4.0 ) ) - 1.0 ) * 0.5 );
											let nodeConst200 = ( nodeConst199 * 3.4 );
											let nodeConst207 = ( ( ( nodeConst200 - 1.55 ) / 0.5 ) + 0.5 );
											nodeVar365 = vec2<f32>( ( ( tsl_mod_float( nodeConst206, 4.0 ) + fract( nodeConst205 ) ) / 4.0 ), ( 1.0 - ( ( ( floor( ( nodeConst206 / 4.0 ) ) + 8.0 ) + ( 1.0 - nodeConst207 ) ) / 10.0 ) ) );

										} else {

											let nodeConst192 = ( nodeConst189 > 31.5 );

											if ( nodeConst192 ) {

												nodeVar368 = 32.0;

											} else {

												nodeVar368 = 0.0;

											}

											let nodeConst193 = max( ( ( nodeConst189 - nodeVar368 ) / 6.0 ), 1.0 );

											if ( ( nodeConst193 < 1.45 ) ) {

												nodeVar367 = 1.0;

											} else {


												if ( ( nodeConst193 < 2.4 ) ) {

													nodeVar369 = 2.0;

												} else {

													nodeVar369 = 4.0;

												}

												nodeVar367 = nodeVar369;

											}


											if ( nodeConst192 ) {

												let nodeConst199 = ( ( ( nodeConst79.w - ( nodeConst189 * 4.0 ) ) - 1.0 ) * 0.5 );
												nodeVar370 = ( 1.0 - nodeConst199 );

											} else {

												let nodeConst191 = ( ( ( nodeConst79.z - ( nodeConst190 * 4.0 ) ) - 1.0 ) * 0.5 );
												nodeVar370 = nodeConst191;

											}

											let nodeConst208 = ( clamp( nodeVar370, 0.0, 0.999 ) * nodeVar367 );
											let nodeConst209 = floor( nodeConst208 );

											if ( nodeConst192 ) {

												let nodeConst191 = ( ( ( nodeConst79.z - ( nodeConst190 * 4.0 ) ) - 1.0 ) * 0.5 );
												let nodeConst210 = ( nodeConst193 / nodeVar367 );
												let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
												nodeVar371 = ( ( ( nodeConst191 - 0.5 ) / nodeConst211 ) + 0.5 );

											} else {

												let nodeConst210 = ( nodeConst193 / nodeVar367 );
												let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
												let nodeConst212 = ( ( ( ( fract( nodeConst208 ) - 0.5 ) * nodeConst210 ) / nodeConst211 ) + 0.5 );
												nodeVar371 = nodeConst212;

											}


											if ( nodeConst192 ) {

												let nodeConst210 = ( nodeConst193 / nodeVar367 );
												let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
												let nodeConst212 = ( ( ( ( fract( nodeConst208 ) - 0.5 ) * nodeConst210 ) / nodeConst211 ) + 0.5 );
												nodeVar372 = ( 1.0 - nodeConst212 );

											} else {

												let nodeConst199 = ( ( ( nodeConst79.w - ( nodeConst189 * 4.0 ) ) - 1.0 ) * 0.5 );
												let nodeConst210 = ( nodeConst193 / nodeVar367 );
												let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
												nodeVar372 = ( ( ( nodeConst199 - 0.5 ) / nodeConst211 ) + 0.5 );

											}

											nodeVar365 = vec2<f32>( ( ( ( ( 4.0 - nodeVar367 ) + nodeConst209 ) + nodeVar371 ) / 4.0 ), ( 1.0 - ( ( tsl_mod_float( nodeConst190, 8.0 ) + ( 1.0 - nodeVar372 ) ) / 10.0 ) ) );

										}

										nodeVar133 = textureSample( nodeUniform6, nodeUniform6_sampler, nodeVar365 );

										if ( nodeConst188 ) {

											let nodeConst191 = ( ( ( nodeConst79.z - ( nodeConst190 * 4.0 ) ) - 1.0 ) * 0.5 );
											let nodeConst192 = ( nodeConst189 > 31.5 );

											if ( nodeConst192 ) {

												nodeVar374 = 32.0;

											} else {

												nodeVar374 = 0.0;

											}

											let nodeConst193 = max( ( ( nodeConst189 - nodeVar374 ) / 6.0 ), 1.0 );
											let nodeConst194 = ( nodeConst193 * 3.4 );
											let nodeConst195 = max( floor( ( ( nodeConst194 / 2.7 ) + 0.5 ) ), 1.0 );
											let nodeConst196 = ( clamp( nodeConst191, 0.0, 0.9999 ) * nodeConst195 );
											let nodeConst197 = ( nodeConst194 / nodeConst195 );
											let nodeConst198 = ( fract( nodeConst196 ) * nodeConst197 );
											let nodeConst205 = ( ( ( nodeConst198 - ( nodeConst197 * 0.5 ) ) / 0.5 ) + 1.0 );
											let nodeConst199 = ( ( ( nodeConst79.w - ( nodeConst189 * 4.0 ) ) - 1.0 ) * 0.5 );
											let nodeConst200 = ( nodeConst199 * 3.4 );
											let nodeConst207 = ( ( ( nodeConst200 - 1.55 ) / 0.5 ) + 0.5 );
											nodeVar373 = ( ( ( ( step( 0.0, nodeConst205 ) * step( nodeConst205, 1.999 ) ) * step( abs( ( fract( nodeConst205 ) - 0.5 ) ), 0.44 ) ) * step( 0.0, nodeConst207 ) ) * step( nodeConst207, 1.0 ) );

										} else {

											let nodeConst192 = ( nodeConst189 > 31.5 );

											if ( nodeConst192 ) {

												let nodeConst191 = ( ( ( nodeConst79.z - ( nodeConst190 * 4.0 ) ) - 1.0 ) * 0.5 );

												if ( nodeConst192 ) {

													nodeVar376 = 32.0;

												} else {

													nodeVar376 = 0.0;

												}

												let nodeConst193 = max( ( ( nodeConst189 - nodeVar376 ) / 6.0 ), 1.0 );

												if ( ( nodeConst193 < 1.45 ) ) {

													nodeVar377 = 1.0;

												} else {


													if ( ( nodeConst193 < 2.4 ) ) {

														nodeVar378 = 2.0;

													} else {

														nodeVar378 = 4.0;

													}

													nodeVar377 = nodeVar378;

												}

												let nodeConst210 = ( nodeConst193 / nodeVar377 );
												let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
												nodeVar375 = ( ( ( nodeConst191 - 0.5 ) / nodeConst211 ) + 0.5 );

											} else {


												if ( nodeConst192 ) {

													let nodeConst199 = ( ( ( nodeConst79.w - ( nodeConst189 * 4.0 ) ) - 1.0 ) * 0.5 );
													nodeVar379 = ( 1.0 - nodeConst199 );

												} else {

													let nodeConst191 = ( ( ( nodeConst79.z - ( nodeConst190 * 4.0 ) ) - 1.0 ) * 0.5 );
													nodeVar379 = nodeConst191;

												}


												if ( nodeConst192 ) {

													nodeVar381 = 32.0;

												} else {

													nodeVar381 = 0.0;

												}

												let nodeConst193 = max( ( ( nodeConst189 - nodeVar381 ) / 6.0 ), 1.0 );

												if ( ( nodeConst193 < 1.45 ) ) {

													nodeVar380 = 1.0;

												} else {


													if ( ( nodeConst193 < 2.4 ) ) {

														nodeVar382 = 2.0;

													} else {

														nodeVar382 = 4.0;

													}

													nodeVar380 = nodeVar382;

												}

												let nodeConst208 = ( clamp( nodeVar379, 0.0, 0.999 ) * nodeVar380 );
												let nodeConst210 = ( nodeConst193 / nodeVar380 );
												let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
												let nodeConst212 = ( ( ( ( fract( nodeConst208 ) - 0.5 ) * nodeConst210 ) / nodeConst211 ) + 0.5 );
												nodeVar375 = nodeConst212;

											}


											if ( nodeConst192 ) {


												if ( nodeConst192 ) {

													let nodeConst199 = ( ( ( nodeConst79.w - ( nodeConst189 * 4.0 ) ) - 1.0 ) * 0.5 );
													nodeVar384 = ( 1.0 - nodeConst199 );

												} else {

													let nodeConst191 = ( ( ( nodeConst79.z - ( nodeConst190 * 4.0 ) ) - 1.0 ) * 0.5 );
													nodeVar384 = nodeConst191;

												}


												if ( nodeConst192 ) {

													nodeVar386 = 32.0;

												} else {

													nodeVar386 = 0.0;

												}

												let nodeConst193 = max( ( ( nodeConst189 - nodeVar386 ) / 6.0 ), 1.0 );

												if ( ( nodeConst193 < 1.45 ) ) {

													nodeVar385 = 1.0;

												} else {


													if ( ( nodeConst193 < 2.4 ) ) {

														nodeVar387 = 2.0;

													} else {

														nodeVar387 = 4.0;

													}

													nodeVar385 = nodeVar387;

												}

												let nodeConst208 = ( clamp( nodeVar384, 0.0, 0.999 ) * nodeVar385 );
												let nodeConst210 = ( nodeConst193 / nodeVar385 );
												let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
												let nodeConst212 = ( ( ( ( fract( nodeConst208 ) - 0.5 ) * nodeConst210 ) / nodeConst211 ) + 0.5 );
												nodeVar383 = ( 1.0 - nodeConst212 );

											} else {

												let nodeConst199 = ( ( ( nodeConst79.w - ( nodeConst189 * 4.0 ) ) - 1.0 ) * 0.5 );

												if ( nodeConst192 ) {

													nodeVar388 = 32.0;

												} else {

													nodeVar388 = 0.0;

												}

												let nodeConst193 = max( ( ( nodeConst189 - nodeVar388 ) / 6.0 ), 1.0 );

												if ( ( nodeConst193 < 1.45 ) ) {

													nodeVar389 = 1.0;

												} else {


													if ( ( nodeConst193 < 2.4 ) ) {

														nodeVar390 = 2.0;

													} else {

														nodeVar390 = 4.0;

													}

													nodeVar389 = nodeVar390;

												}

												let nodeConst210 = ( nodeConst193 / nodeVar389 );
												let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
												nodeVar383 = ( ( ( nodeConst199 - 0.5 ) / nodeConst211 ) + 0.5 );

											}

											nodeVar373 = ( ( ( ( step( 0.0, nodeVar375 ) * step( nodeVar375, 1.0 ) ) * step( 0.0, nodeVar383 ) ) * step( nodeVar383, 1.0 ) ) * step( 0.5, nodeConst189 ) );

										}

										let nodeConst213 = ( nodeVar133.x * nodeVar373 );
										nodeVar338 = mix( mix( ( mix( nodeUniform5.value[ i32( floor( ( nodeConst79.y + 0.5 ) ) ) ].xyz, vec3<f32>( dot( nodeUniform5.value[ i32( floor( ( nodeConst79.y + 0.5 ) ) ) ].xyz, vec3<f32>( 0.2126, 0.7152, 0.0722 ) ) ), 0.55 ) * vec3<f32>( 0.22 ) ), vec3<f32>( 0.055, 0.035, 0.025 ), fn5( u32( ( nodeConst190 + 300.0 ) ) ) ), mix( vec3<f32>( 0.5, 0.42, 0.28 ), vec3<f32>( 0.42, 0.2, 0.07 ), step( 0.5, nodeConst251 ) ), nodeConst213 );

									}

									nodeVar308 = nodeVar338;

								}

								let nodeConst191 = ( ( ( nodeConst79.z - ( nodeConst190 * 4.0 ) ) - 1.0 ) * 0.5 );
								let nodeConst199 = ( ( ( nodeConst79.w - ( nodeConst189 * 4.0 ) ) - 1.0 ) * 0.5 );
								let nodeConst253 = ( min( max( ( ( max( abs( ( nodeConst191 - 0.5 ) ), abs( ( nodeConst199 - 0.5 ) ) ) - 0.46 ) * 25.0 ), 0.0 ), 1.0 ) * step( 0.5, nodeConst189 ) );
								nodeVar307 = mix( nodeVar308, vec3<f32>( 0.05, 0.045, 0.04 ), ( nodeConst253 * 0.8 ) );

							} else {

								normalWorldGeometry = normalize( v_normalWorldGeometry );
								let nodeConst5 = abs( normalWorldGeometry );
								let nodeConst6 = ( nodeConst5.y > 0.6 );

								if ( ( ( nodeConst3 == 27.0 ) && ( ! nodeConst6 ) ) ) {

									let nodeConst79 = ( nodeVarying10 * vec4<f32>( 255.0 ) );

									if ( ( nodeConst5.x > nodeConst5.z ) ) {

										nodeVar392 = v_positionWorld.z;

									} else {

										nodeVar392 = v_positionWorld.x;

									}

									let nodeConst254 = ( nodeVar392 / 1.5 );
									let nodeConst255 = fwidth( nodeConst254 );
									nodeVar391 = ( nodeUniform5.value[ i32( floor( ( nodeConst79.y + 0.5 ) ) ) ].xyz * vec3<f32>( ( 1.0 - ( ( ( 1.0 - smoothstep( ( 0.08 * 0.5 ), ( nodeConst255 + 0.04 ), abs( ( fract( ( nodeConst254 - 0.5 ) ) - 0.5 ) ) ) ) * ( 1.0 - smoothstep( 0.12, 0.5, nodeConst255 ) ) ) * 0.45 ) ) ) );

								} else {


									if ( ( ( nodeConst3 == 29.0 ) && nodeConst6 ) ) {

										let nodeConst79 = ( nodeVarying10 * vec4<f32>( 255.0 ) );
										nodeVar393 = ( nodeUniform5.value[ i32( floor( ( nodeConst79.y + 0.5 ) ) ) ].xyz * vec3<f32>( 0.16 ) );

									} else {


										if ( ( ( nodeConst3 == 25.0 ) && ( ! nodeConst6 ) ) ) {

											let nodeConst79 = ( nodeVarying10 * vec4<f32>( 255.0 ) );
											let nodeConst256 = smoothstep( 40.0, 220.0, length( ( v_positionWorld - render.cameraPosition ) ) );

											if ( ( nodeConst5.x > nodeConst5.z ) ) {

												nodeVar395 = v_positionWorld.z;

											} else {

												nodeVar395 = v_positionWorld.x;

											}

											let nodeConst81 = floor( ( nodeConst79.w + 0.5 ) );
											let nodeConst257 = ( nodeVar395 / 1.6 );
											let nodeConst258 = fwidth( nodeConst257 );
											let nodeConst259 = ( step( 0.1, fract( ( v_positionWorld.y / 3.8 ) ) ) * ( 1.0 - ( ( 1.0 - smoothstep( ( 0.08 * 0.5 ), ( nodeConst258 + 0.04 ), abs( ( fract( ( nodeConst257 - 0.5 ) ) - 0.5 ) ) ) ) * ( 1.0 - smoothstep( 0.12, 0.5, nodeConst258 ) ) ) ) );
											nodeVar394 = mix( ( nodeUniform5.value[ i32( floor( ( nodeConst79.y + 0.5 ) ) ) ].xyz * vec3<f32>( ( 1.0 - ( nodeConst256 * 0.55 ) ) ) ), mix( vec3<f32>( 0.026, 0.034, 0.044 ), vec3<f32>( 0.13, 0.125, 0.16 ), ( smoothstep( 0.35, 1.0, fract( ( v_positionWorld.y / 3.8 ) ) ) * ( ( fn5( u32( ( ( ( floor( ( nodeVar395 / 1.6 ) ) + ( floor( ( v_positionWorld.y / 3.8 ) ) * 131.0 ) ) + ( nodeConst81 * 17.0 ) ) + 500.0 ) ) ) * 0.8 ) + 0.2 ) ) ), ( mix( nodeConst259, 0.95, ( nodeConst256 * 0.6 ) ) * 0.88 ) );

										} else {


											if ( ( ( nodeConst3 == 19.0 ) && ( normalWorldGeometry.y > 0.6 ) ) ) {

												let nodeConst79 = ( nodeVarying10 * vec4<f32>( 255.0 ) );
												let nodeConst260 = floor( ( v_positionWorld.xz.x / 0.92 ) );
												let nodeConst261 = ( ( v_positionWorld.xz.y / 2.6 ) + ( fn5( u32( ( nodeConst260 + 5100.0 ) ) ) * 0.7 ) );
												let nodeConst262 = fn5( u32( ( ( ( floor( nodeConst261 ) * 29.0 ) + ( nodeConst260 * 131.0 ) ) + 6400.0 ) ) );
												let nodeConst263 = fract( ( nodeConst262 * 57.0 ) );
												let nodeConst264 = ( fwidth( v_positionWorld.xz.x ) + fwidth( v_positionWorld.xz.y ) );
												let nodeConst265 = smoothstep( 0.7, 0.15, nodeConst264 );

												if ( nodeConst6 ) {

													nodeVar397 = v_positionWorld.xz;

												} else {


													if ( ( nodeConst5.x > nodeConst5.z ) ) {

														nodeVar398 = v_positionWorld.z;

													} else {

														nodeVar398 = v_positionWorld.x;

													}

													nodeVar397 = vec2<f32>( nodeVar398, v_positionWorld.y );

												}

												let nodeConst7 = vec2<f32>( ( ( nodeVar397.x * 0.81 ) - ( nodeVar397.y * 0.59 ) ), ( ( nodeVar397.x * 0.59 ) + ( nodeVar397.y * 0.81 ) ) );
												nodeVar8 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 0.37 ) ) + vec2<f32>( 0.53, 0.29 ) ) );
												nodeVar3 = textureSample( nodeUniform0, nodeUniform0_sampler, ( nodeConst7 * vec2<f32>( 0.021 ) ) );
												nodeVar4 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 0.13 ) ) + vec2<f32>( 0.31, 0.17 ) ) );
												let nodeConst9 = smoothstep( 45.0, 6.0, length( ( v_positionWorld - render.cameraPosition ) ) );
												nodeVar9 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 1.9 ) ) + vec2<f32>( 0.17, 0.71 ) ) );
												let nodeConst10 = smoothstep( 18.0, 4.0, length( ( v_positionWorld - render.cameraPosition ) ) );
												let nodeConst11 = smoothstep( 0.4, 0.68, ( ( ( nodeVar3.x * 0.6 ) + ( nodeVar4.x * 0.4 ) ) + ( ( ( ( nodeVar8.y - 0.5 ) * nodeConst9 ) + ( ( nodeVar9.x - 0.5 ) * nodeConst10 ) ) * 0.2 ) ) );
												let nodeConst266 = ( fract( nodeConst261 ) * 2.6 );
												nodeVar396 = mix( ( mix( ( mix( nodeUniform5.value[ i32( floor( ( nodeConst79.y + 0.5 ) ) ) ].xyz, mix( mix( vec3<f32>( 0.12, 0.2, 0.19 ), vec3<f32>( 0.25, 0.09, 0.05 ), step( 0.92, nodeConst263 ) ), vec3<f32>( 0.3, 0.3, 0.29 ), step( 0.96, nodeConst263 ) ), ( ( step( 0.89, nodeConst263 ) * nodeConst265 ) * 0.8 ) ) * vec3<f32>( mix( 1.0, ( ( nodeConst262 * 0.5 ) + 0.74 ), nodeConst265 ) ) ), mix( vec3<f32>( 0.13, 0.05, 0.022 ), vec3<f32>( 0.24, 0.105, 0.045 ), nodeVar8.x ), ( smoothstep( 0.52, 0.78, ( ( ( ( nodeConst11 * 0.55 ) + ( ( smoothstep( 0.9, 0.0, nodeConst266 ) * nodeConst265 ) * 0.28 ) ) + ( ( ( nodeVar8.x - 0.5 ) * nodeConst9 ) * 0.5 ) ) + ( ( nodeConst262 * 0.2 ) * nodeConst265 ) ) ) * 0.75 ) ) * vec3<f32>( ( ( ( cos( ( v_positionWorld.xz.x * 54.63639397547466 ) ) * smoothstep( 0.05, 0.012, nodeConst264 ) ) * 0.16 ) + 1.0 ) ) ), vec3<f32>( 0.03, 0.024, 0.02 ), ( ( max( smoothstep( ( ( nodeConst264 * 0.7 ) + 0.03 ), 0.012, nodeConst266 ), smoothstep( ( 0.448 - ( nodeConst264 * 0.7 ) ), 0.455, ( abs( ( fract( ( v_positionWorld.xz.x / 0.92 ) ) - 0.5 ) ) * 0.92 ) ) ) * nodeConst265 ) * 0.7 ) );

											} else {


												if ( ( ( nodeConst3 == 19.0 ) || ( nodeConst3 == 38.0 ) ) ) {

													let nodeConst79 = ( nodeVarying10 * vec4<f32>( 255.0 ) );

													if ( nodeConst6 ) {

														nodeVar400 = v_positionWorld.x;

													} else {


														if ( ( nodeConst5.x > nodeConst5.z ) ) {

															nodeVar401 = v_positionWorld.z;

														} else {

															nodeVar401 = v_positionWorld.x;

														}

														nodeVar400 = nodeVar401;

													}

													let nodeConst267 = ( nodeVar400 / 0.5 );
													let nodeConst268 = fwidth( nodeConst267 );
													nodeVar399 = ( nodeUniform5.value[ i32( floor( ( nodeConst79.y + 0.5 ) ) ) ].xyz * vec3<f32>( ( 1.0 - ( ( ( 1.0 - smoothstep( ( 0.3 * 0.5 ), ( nodeConst268 + 0.15 ), abs( ( fract( ( nodeConst267 - 0.5 ) ) - 0.5 ) ) ) ) * ( 1.0 - smoothstep( 0.12, 0.5, nodeConst268 ) ) ) * 0.2 ) ) ) );

												} else {


													if ( ( ( nodeConst3 == 18.0 ) && ( normalWorldGeometry.y > 0.6 ) ) ) {

														let nodeConst79 = ( nodeVarying10 * vec4<f32>( 255.0 ) );
														let nodeConst65 = floor( ( v_positionWorld.xz.y / 0.74 ) );
														let nodeConst66 = vec2<f32>( ( ( v_positionWorld.xz.x / 1.16 ) + ( fn5( u32( ( nodeConst65 + 3100.0 ) ) ) * 0.8 ) ), ( v_positionWorld.xz.y / 0.74 ) );
														let nodeConst67 = fn5( u32( ( ( ( floor( nodeConst66.x ) * 13.0 ) + ( nodeConst65 * 173.0 ) ) + 7700.0 ) ) );
														let nodeConst68 = ( fwidth( v_positionWorld.xz.x ) + fwidth( v_positionWorld.xz.y ) );
														let nodeConst69 = smoothstep( 0.55, 0.12, nodeConst68 );
														let nodeConst70 = mix( 0.5, nodeConst67, nodeConst69 );

														if ( nodeConst6 ) {

															nodeVar403 = v_positionWorld.xz;

														} else {


															if ( ( nodeConst5.x > nodeConst5.z ) ) {

																nodeVar404 = v_positionWorld.z;

															} else {

																nodeVar404 = v_positionWorld.x;

															}

															nodeVar403 = vec2<f32>( nodeVar404, v_positionWorld.y );

														}

														let nodeConst7 = vec2<f32>( ( ( nodeVar403.x * 0.81 ) - ( nodeVar403.y * 0.59 ) ), ( ( nodeVar403.x * 0.59 ) + ( nodeVar403.y * 0.81 ) ) );
														nodeVar8 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 0.37 ) ) + vec2<f32>( 0.53, 0.29 ) ) );
														let nodeConst9 = smoothstep( 45.0, 6.0, length( ( v_positionWorld - render.cameraPosition ) ) );
														let nodeConst76 = fract( ( nodeConst67 * 71.0 ) );
														let nodeConst71 = ( fract( nodeConst66 ) - vec2<f32>( 0.5 ) );
														let nodeConst72 = ( ( 0.028 + ( nodeVar8.x * 0.03 ) ) * 1.0 );
														let nodeConst73 = max( ( ( abs( nodeConst71.x ) * 1.16 ) - ( 0.58 - nodeConst72 ) ), ( ( abs( nodeConst71.y ) * 0.74 ) - ( 0.37 - nodeConst72 ) ) );
														let nodeConst74 = ( smoothstep( ( ( nodeConst68 * -0.7 ) - 0.006 ), ( ( nodeConst68 * 0.7 ) + 0.006 ), nodeConst73 ) * nodeConst69 );
														let nodeConst75 = ( ( smoothstep( -0.05, -0.012, nodeConst73 ) * ( 1.0 - nodeConst74 ) ) * nodeConst9 );
														nodeVar4 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 0.13 ) ) + vec2<f32>( 0.31, 0.17 ) ) );
														nodeVar402 = mix( ( ( ( nodeUniform5.value[ i32( floor( ( nodeConst79.y + 0.5 ) ) ) ].xyz * vec3<f32>( ( ( ( nodeConst70 * 0.36 ) + 0.8 ) * mix( 1.0, ( ( nodeVar8.x * 0.5 ) + 0.75 ), nodeConst9 ) ) ) ) * mix( vec3<f32>( 1.0, 1.0, 1.0 ), vec3<f32>( 1.12, 1.06, 0.96 ), ( step( 0.88, nodeConst76 ) * nodeConst69 ) ) ) * vec3<f32>( ( ( nodeConst75 * 0.22 ) + 1.0 ) ) ), ( nodeUniform5.value[ i32( floor( ( nodeConst79.y + 0.5 ) ) ) ].xyz * vec3<f32>( 0.36, 0.37, 0.31 ) ), max( ( nodeConst74 * 0.9 ), ( ( ( ( smoothstep( 0.03, 0.0, abs( ( ( ( nodeVar4.y * 0.6 ) + ( nodeVar8.y * 0.4 ) ) - 0.5 ) ) ) * step( nodeConst76, 0.22 ) ) * nodeConst69 ) * nodeConst9 ) * 0.7 ) ) );

													} else {


														if ( ( nodeConst3 == 16.0 ) ) {

															let nodeConst79 = ( nodeVarying10 * vec4<f32>( 255.0 ) );

															if ( nodeConst6 ) {

																nodeVar406 = v_positionWorld.xz;

															} else {


																if ( ( nodeConst5.x > nodeConst5.z ) ) {

																	nodeVar407 = v_positionWorld.z;

																} else {

																	nodeVar407 = v_positionWorld.x;

																}

																nodeVar406 = vec2<f32>( nodeVar407, v_positionWorld.y );

															}

															let nodeConst269 = floor( ( nodeVar406.y / 1.2 ) );
															let nodeConst270 = vec2<f32>( ( ( nodeVar406.x / 2.4 ) + ( tsl_mod_float( nodeConst269, 2.0 ) * 0.5 ) ), ( nodeVar406.y / 1.2 ) );
															let nodeConst81 = floor( ( nodeConst79.w + 0.5 ) );
															let nodeConst271 = fn5( u32( ( ( ( ( floor( nodeConst270.x ) * 7.0 ) + ( nodeConst269 * 113.0 ) ) + nodeConst81 ) + 8200.0 ) ) );

															if ( nodeConst6 ) {

																nodeVar408 = 17.0;

															} else {

																nodeVar408 = 0.0;

															}

															let nodeConst272 = fn5( u32( ( ( ( ( floor( ( nodeVar406.y / 3.6 ) ) * 31.0 ) + nodeConst81 ) + ( floor( ( nodeVar406.x / 9.6 ) ) * nodeVar408 ) ) + 8800.0 ) ) );
															let nodeConst273 = fract( ( fn5( u32( ( ( nodeConst81 * 19.0 ) + 6100.0 ) ) ) * 5.0 ) );

															if ( ( ( nodeConst273 * 3.0 ) > 2.0 ) ) {

																nodeVar409 = vec3<f32>( 0.42, 0.33, 0.15 );

															} else {


																if ( ( ( nodeConst273 * 3.0 ) > 1.0 ) ) {

																	nodeVar410 = vec3<f32>( 0.2, 0.36, 0.3 );

																} else {

																	nodeVar410 = vec3<f32>( 0.4, 0.15, 0.09 );

																}

																nodeVar409 = nodeVar410;

															}


															if ( nodeConst6 ) {

																nodeVar411 = 0.0;

															} else {

																nodeVar411 = 1.0;

															}

															let nodeConst9 = smoothstep( 45.0, 6.0, length( ( v_positionWorld - render.cameraPosition ) ) );
															let nodeConst7 = vec2<f32>( ( ( nodeVar406.x * 0.81 ) - ( nodeVar406.y * 0.59 ) ), ( ( nodeVar406.x * 0.59 ) + ( nodeVar406.y * 0.81 ) ) );
															nodeVar3 = textureSample( nodeUniform0, nodeUniform0_sampler, ( nodeConst7 * vec2<f32>( 0.021 ) ) );
															nodeVar4 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 0.13 ) ) + vec2<f32>( 0.31, 0.17 ) ) );
															nodeVar8 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 0.37 ) ) + vec2<f32>( 0.53, 0.29 ) ) );
															nodeVar9 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 1.9 ) ) + vec2<f32>( 0.17, 0.71 ) ) );
															let nodeConst10 = smoothstep( 18.0, 4.0, length( ( v_positionWorld - render.cameraPosition ) ) );
															let nodeConst100 = smoothstep( mix( 0.5, 0.545, nodeConst9 ), mix( 0.6, 0.555, nodeConst9 ), ( ( ( nodeVar3.y * 0.7 ) + ( nodeVar4.y * 0.3 ) ) + ( ( ( ( nodeVar8.x - 0.5 ) * nodeConst9 ) + ( ( ( nodeVar9.x - 0.5 ) * nodeConst10 ) * 0.8 ) ) * 0.16 ) ) );
															let nodeConst11 = smoothstep( 0.4, 0.68, ( ( ( nodeVar3.x * 0.6 ) + ( nodeVar4.x * 0.4 ) ) + ( ( ( ( nodeVar8.y - 0.5 ) * nodeConst9 ) + ( ( nodeVar9.x - 0.5 ) * nodeConst10 ) ) * 0.2 ) ) );
															let nodeConst274 = ( ( ( ( ( step( 0.62, fract( ( fn5( u32( ( ( nodeConst81 * 19.0 ) + 6100.0 ) ) ) * 11.0 ) ) ) * smoothstep( 120.0, 300.0, v_positionWorld.y ) ) * nodeVar411 ) * ( 1.0 - nodeConst100 ) ) * ( 1.0 - ( nodeConst11 * 0.5 ) ) ) * 0.6 );
															let nodeConst275 = fwidth( nodeConst270.x );
															let nodeConst276 = fwidth( nodeConst270.y );
															let nodeConst277 = ( 1.0 - ( nodeConst274 / 0.6 ) );

															if ( nodeConst6 ) {

																nodeVar412 = 0.0;

															} else {

																nodeVar412 = smoothstep( 0.45, 0.7, ( fwidth( v_positionWorld.y ) / max( fwidth( nodeVarying7 ), 0.000001 ) ) );

															}

															let nodeConst278 = ( fract( nodeConst270 ) - vec2<f32>( 0.5 ) );
															let nodeConst279 = fwidth( nodeConst270.x );
															let nodeConst280 = ( abs( nodeConst278.x ) * 2.4 );

															if ( nodeConst6 ) {

																nodeVar413 = 0.0;

															} else {

																nodeVar413 = 1.0;

															}

															nodeVar405 = mix( mix( ( ( mix( ( nodeUniform5.value[ i32( floor( ( nodeConst79.y + 0.5 ) ) ) ].xyz * vec3<f32>( ( ( ( nodeConst271 * 0.16 ) + ( nodeConst272 * 0.3 ) ) + 0.78 ) ) ), ( nodeVar409 * vec3<f32>( ( ( nodeConst272 * 0.3 ) + 0.85 ) ) ), nodeConst274 ) * vec3<f32>( ( 1.0 - ( ( ( max( mix( ( 1.0 - smoothstep( 0.006, ( nodeConst275 + 0.006 ), abs( ( fract( nodeConst270.x ) - 0.5 ) ) ) ), 0.012, smoothstep( 0.25, 0.8, nodeConst275 ) ), mix( ( 1.0 - smoothstep( 0.012, ( nodeConst276 + 0.012 ), abs( ( fract( nodeConst270.y ) - 0.5 ) ) ) ), 0.024, smoothstep( 0.25, 0.8, nodeConst276 ) ) ) * 0.34 ) * nodeConst277 ) * nodeVar412 ) ) ) ) * vec3<f32>( ( 1.0 - ( ( ( ( smoothstep( 0.055, 0.035, length( vec2<f32>( ( ( abs( nodeConst278.x ) - 0.32 ) * 2.4 ), ( ( abs( nodeConst278.y ) - 0.27 ) * 1.2 ) ) ) ) * smoothstep( 0.06, 0.015, nodeConst279 ) ) * 0.6 ) * nodeConst277 ) * nodeVar412 ) ) ) ), vec3<f32>( 0.2, 0.085, 0.035 ), ( ( ( ( ( ( ( smoothstep( ( 0.755 - 0.02 ), ( 0.755 + 0.02 ), nodeConst280 ) * ( 1.0 - smoothstep( ( 0.78 - 0.02 ), ( 0.78 + 0.02 ), nodeConst280 ) ) ) * step( 0.62, nodeConst271 ) ) * smoothstep( 0.06, 0.015, nodeConst279 ) ) * nodeVar413 ) * nodeConst277 ) * nodeVar412 ) * ( ( nodeConst10 * 0.15 ) + 0.4 ) ) ), mix( ( nodeUniform5.value[ i32( floor( ( nodeConst79.y + 0.5 ) ) ) ].xyz * vec3<f32>( ( ( nodeConst11 * -0.35 ) + 1.02 ) ) ), mix( vec3<f32>( 0.1, 0.035, 0.018 ), vec3<f32>( 0.24, 0.1, 0.045 ), nodeConst11 ), ( smoothstep( 0.35, 0.75, ( ( nodeConst100 * 0.75 ) + ( nodeConst11 * 0.45 ) ) ) * ( ( nodeConst10 * 0.25 ) + 0.6 ) ) ), step( 1.6, ( nodeUniform5.value[ i32( floor( ( nodeConst79.y + 0.5 ) ) ) ].xyz.x / max( nodeUniform5.value[ i32( floor( ( nodeConst79.y + 0.5 ) ) ) ].xyz.y, 0.001 ) ) ) );

														} else {

															let nodeConst79 = ( nodeVarying10 * vec4<f32>( 255.0 ) );
															nodeVar405 = nodeUniform5.value[ i32( floor( ( nodeConst79.y + 0.5 ) ) ) ].xyz;

														}

														nodeVar402 = nodeVar405;

													}

													nodeVar399 = nodeVar402;

												}

												nodeVar396 = nodeVar399;

											}

											nodeVar394 = nodeVar396;

										}

										nodeVar393 = nodeVar394;

									}

									nodeVar391 = nodeVar393;

								}

								nodeVar307 = nodeVar391;

							}

							nodeVar268 = nodeVar307;

						}

						normalWorldGeometry = normalize( v_normalWorldGeometry );
						let nodeConst5 = abs( normalWorldGeometry );
						let nodeConst6 = ( nodeConst5.y > 0.6 );

						if ( nodeConst6 ) {

							nodeVar414 = v_positionWorld.xz;

						} else {


							if ( ( nodeConst5.x > nodeConst5.z ) ) {

								nodeVar415 = v_positionWorld.z;

							} else {

								nodeVar415 = v_positionWorld.x;

							}

							nodeVar414 = vec2<f32>( nodeVar415, v_positionWorld.y );

						}

						let nodeConst7 = vec2<f32>( ( ( nodeVar414.x * 0.81 ) - ( nodeVar414.y * 0.59 ) ), ( ( nodeVar414.x * 0.59 ) + ( nodeVar414.y * 0.81 ) ) );
						nodeVar4 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 0.13 ) ) + vec2<f32>( 0.31, 0.17 ) ) );

						if ( ( ( nodeConst3 == 19.0 ) || ( nodeConst3 == 38.0 ) ) ) {

							let nodeConst9 = smoothstep( 45.0, 6.0, length( ( v_positionWorld - render.cameraPosition ) ) );
							nodeVar3 = textureSample( nodeUniform0, nodeUniform0_sampler, ( nodeConst7 * vec2<f32>( 0.021 ) ) );
							nodeVar8 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 0.37 ) ) + vec2<f32>( 0.53, 0.29 ) ) );
							nodeVar9 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 1.9 ) ) + vec2<f32>( 0.17, 0.71 ) ) );
							let nodeConst10 = smoothstep( 18.0, 4.0, length( ( v_positionWorld - render.cameraPosition ) ) );
							let nodeConst100 = smoothstep( mix( 0.5, 0.545, nodeConst9 ), mix( 0.6, 0.555, nodeConst9 ), ( ( ( nodeVar3.y * 0.7 ) + ( nodeVar4.y * 0.3 ) ) + ( ( ( ( nodeVar8.x - 0.5 ) * nodeConst9 ) + ( ( ( nodeVar9.x - 0.5 ) * nodeConst10 ) * 0.8 ) ) * 0.16 ) ) );

							if ( ( nodeConst5.x > nodeConst5.z ) ) {

								nodeVar417 = v_positionWorld.z;

							} else {

								nodeVar417 = v_positionWorld.x;

							}

							nodeVar6 = textureSample( nodeUniform0, nodeUniform0_sampler, vec2<f32>( ( ( nodeVar417 * 0.053 ) + ( nodeVar4.y * 0.012 ) ), ( v_positionWorld.y * 0.011 ) ) );

							if ( nodeConst6 ) {

								nodeVar418 = 0.0;

							} else {

								nodeVar418 = 1.0;

							}

							let nodeConst8 = ( ( smoothstep( 0.5, 0.85, nodeVar6.z ) * smoothstep( 0.42, 0.62, mix( nodeVar3.y, nodeVar4.x, 0.45 ) ) ) * nodeVar418 );
							nodeVar416 = ( ( nodeConst100 * 0.45 ) + ( nodeConst8 * 0.3 ) );

						} else {

							nodeVar416 = 0.0;

						}

						nodeVar3 = textureSample( nodeUniform0, nodeUniform0_sampler, ( nodeConst7 * vec2<f32>( 0.021 ) ) );
						nodeVar8 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 0.37 ) ) + vec2<f32>( 0.53, 0.29 ) ) );
						let nodeConst9 = smoothstep( 45.0, 6.0, length( ( v_positionWorld - render.cameraPosition ) ) );
						nodeVar9 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 1.9 ) ) + vec2<f32>( 0.17, 0.71 ) ) );
						let nodeConst10 = smoothstep( 18.0, 4.0, length( ( v_positionWorld - render.cameraPosition ) ) );
						let nodeConst11 = smoothstep( 0.4, 0.68, ( ( ( nodeVar3.x * 0.6 ) + ( nodeVar4.x * 0.4 ) ) + ( ( ( ( nodeVar8.y - 0.5 ) * nodeConst9 ) + ( ( nodeVar9.x - 0.5 ) * nodeConst10 ) ) * 0.2 ) ) );

						if ( ( nodeConst5.x > nodeConst5.z ) ) {

							nodeVar419 = v_positionWorld.z;

						} else {

							nodeVar419 = v_positionWorld.x;

						}

						nodeVar6 = textureSample( nodeUniform0, nodeUniform0_sampler, vec2<f32>( ( ( nodeVar419 * 0.053 ) + ( nodeVar4.y * 0.012 ) ), ( v_positionWorld.y * 0.011 ) ) );

						if ( nodeConst6 ) {

							nodeVar420 = 0.0;

						} else {

							nodeVar420 = 1.0;

						}

						let nodeConst8 = ( ( smoothstep( 0.5, 0.85, nodeVar6.z ) * smoothstep( 0.42, 0.62, mix( nodeVar3.y, nodeVar4.x, 0.45 ) ) ) * nodeVar420 );
						let nodeConst62 = ( mix( 1.0, ( ( nodeVar8.w * 0.34 ) + 0.8 ), nodeConst9 ) * mix( 1.0, ( ( ( nodeVar9.w * 0.3 ) + ( nodeVar9.x * 0.36 ) ) + 0.68 ), nodeConst10 ) );
						nodeVar117 = ( ( ( ( mix( nodeVar268, mix( vec3<f32>( 0.17, 0.07, 0.03 ), vec3<f32>( 0.26, 0.12, 0.05 ), nodeVar4.w ), nodeVar416 ) * mix( vec3<f32>( 1.06, 1.05, 1.03 ), vec3<f32>( 0.6, 0.6, 0.56 ), nodeConst11 ) ) * vec3<f32>( ( 1.0 - ( nodeConst8 * 0.42 ) ) ) ) * vec3<f32>( ( ( nodeVar4.w * 0.16 ) + 0.92 ) ) ) * vec3<f32>( nodeConst62 ) );

					}

					nodeVar116 = nodeVar117;

				} else {


					if ( ( nodeConst3 > 3.5 ) ) {

						nodeVar421 = vec3<f32>( 0.25818285291079235, 0.2746773120495699, 0.20155625378383743 );

					} else {


						if ( ( nodeConst3 > 2.5 ) ) {

							nodeVar422 = vec3<f32>( 0.46207699964472876, 0.16202937562896222, 0.11443537381770343 );

						} else {


							if ( ( nodeConst3 > 1.5 ) ) {

								nodeVar423 = vec3<f32>( 0.21223075740342198, 0.4232676699760063, 0.23839757380151394 );

							} else {


								if ( ( nodeConst3 > 0.5 ) ) {

									nodeVar424 = vec3<f32>( 0.34670405634441115, 0.3277780980458375, 0.2874408377161099 );

								} else {

									nodeVar424 = vec3<f32>( 0.3967552307153359, 0.3813260114221238, 0.33245153633549385 );

								}

								nodeVar423 = nodeVar424;

							}

							nodeVar422 = nodeVar423;

						}

						nodeVar421 = nodeVar422;

					}

					nodeVar116 = nodeVar421;

				}

				nodeVar66 = nodeVar116;

			}

			nodeVar29 = nodeVar66;

		}

		nodeVar0 = nodeVar29;

	}

	DiffuseColor = vec4<f32>( nodeVar0, 1.0 );
	DiffuseColor.w = ( DiffuseColor.w * object.nodeUniform7 );
	DiffuseColor.w = 1.0;
	Metalness = object.nodeUniform8;
	normalViewGeometry = normalize( v_normalViewGeometry );
	let nodeConst281 = max( abs( dpdx( normalViewGeometry ) ), abs( - dpdy( normalViewGeometry ) ) );
	Roughness = min( ( max( object.nodeUniform9, 0.045 ) + max( max( nodeConst281.x, nodeConst281.y ), nodeConst281.z ) ), 1.0 );
	SpecularColor = vec3<f32>( 0.04, 0.04, 0.04 );
	SpecularColorBlended = mix( vec3<f32>( 0.04, 0.04, 0.04 ), DiffuseColor.xyz, Metalness );
	SpecularF90 = 1.0;
	DiffuseContribution = ( DiffuseColor.xyz * vec3<f32>( ( 1.0 - object.nodeUniform8 ) ) );
	let nodeConst78 = ( ( nodeVarying9 == 80.0 ) && ( nodeConst3 == 16.0 ) );

	if ( nodeConst78 ) {

		nodeVar425 = vec3<f32>( 0.0, 0.0, 0.0 );

	} else {

		let nodeConst122 = ( ( nodeConst3 > 63.5 ) && ( nodeConst3 < 79.5 ) );
		let nodeConst123 = ( nodeConst3 > 79.5 );
		normalWorldGeometry = normalize( v_normalWorldGeometry );
		let nodeConst5 = abs( normalWorldGeometry );
		let nodeConst6 = ( nodeConst5.y > 0.6 );

		if ( ( ( nodeConst122 || nodeConst123 ) && ( ! nodeConst6 ) ) ) {

			let nodeConst80 = floor( nodeVarying11 );

			if ( nodeConst78 ) {

				nodeVar429 = nodeVarying9;

			} else {

				nodeVar429 = nodeConst3;

			}

			let nodeConst83 = ( nodeVar429 > 79.5 );

			if ( nodeConst83 ) {

				nodeVar428 = ( v_positionWorld.y / 3.2 );

			} else {

				nodeVar428 = ( ( v_positionWorld.y / 3.0 ) - ( ( nodeVar429 - 64.0 ) / 12.0 ) );

			}

			let nodeConst84 = floor( nodeVar428 );
			let nodeConst79 = ( nodeVarying10 * vec4<f32>( 255.0 ) );
			let nodeConst81 = floor( ( nodeConst79.w + 0.5 ) );
			nodeVar430 = fn5( u32( ( ( ( floor( ( nodeConst80 / 2.0 ) ) + ( nodeConst84 * 29.0 ) ) + ( nodeConst81 * 53.0 ) ) + 7.0 ) ) );

			if ( ( fract( ( nodeVar430 * 91.0 ) ) < 0.62 ) ) {

				nodeVar427 = mix( vec3<f32>( 1.0, 0.48, 0.17 ), vec3<f32>( 1.0, 0.72, 0.4 ), fract( ( nodeVar430 * 37.0 ) ) );

			} else {


				if ( ( fract( ( nodeVar430 * 91.0 ) ) < 0.8 ) ) {

					nodeVar431 = vec3<f32>( 0.62, 0.86, 1.0 );

				} else {


					if ( ( fract( ( nodeVar430 * 91.0 ) ) < 0.9 ) ) {

						nodeVar432 = vec3<f32>( 1.0, 0.24, 0.12 );

					} else {

						nodeVar432 = vec3<f32>( 0.5, 1.0, 0.74 );

					}

					nodeVar431 = nodeVar432;

				}

				nodeVar427 = nodeVar431;

			}

			let nodeConst87 = smoothstep( 70.0, 300.0, v_positionWorld.y );
			let nodeConst282 = step( ( 0.67 + ( nodeConst87 * -0.03 ) ), nodeVar430 );
			let nodeConst283 = fract( ( nodeVar430 * 59.0 ) );

			if ( ( ( nodeConst283 * 5.0 ) > 4.0 ) ) {

				nodeVar433 = vec3<f32>( 0.72, 0.7, 0.64 );

			} else {


				if ( ( ( nodeConst283 * 5.0 ) > 3.0 ) ) {

					nodeVar434 = vec3<f32>( 0.72, 0.5, 0.12 );

				} else {


					if ( ( ( nodeConst283 * 5.0 ) > 2.0 ) ) {

						nodeVar435 = vec3<f32>( 0.1, 0.22, 0.5 );

					} else {


						if ( ( ( nodeConst283 * 5.0 ) > 1.0 ) ) {

							nodeVar436 = vec3<f32>( 0.08, 0.36, 0.3 );

						} else {

							nodeVar436 = vec3<f32>( 0.62, 0.1, 0.07 );

						}

						nodeVar435 = nodeVar436;

					}

					nodeVar434 = nodeVar435;

				}

				nodeVar433 = nodeVar434;

			}

			let nodeConst98 = fract( nodeVarying11 );
			nodeVar43 = fn5( u32( ( ( ( ( nodeConst80 * 3.0 ) + ( nodeConst84 * 127.0 ) ) + ( nodeConst81 * 31.0 ) ) + 500.0 ) ) );

			if ( ( step( 0.8, fract( ( nodeVar43 * 53.0 ) ) ) > 0.5 ) ) {

				nodeVar437 = fract( ( nodeVar43 * 131.0 ) );

			} else {

				let nodeConst82 = floor( ( nodeConst81 * 1.7 ) );
				nodeVar32 = fn5( u32( ( ( ( ( floor( ( ( nodeConst80 + nodeConst82 ) / 4.0 ) ) * 13.0 ) + ( floor( ( ( nodeConst84 + ( nodeConst81 * 3.0 ) ) / 7.0 ) ) * 71.0 ) ) + ( nodeConst81 * 29.0 ) ) + 1700.0 ) ) );
				nodeVar437 = fract( ( nodeVar32 * 37.0 ) );

			}

			nodeVar45 = nodeVar437;
			let nodeConst94 = step( nodeVar45, 0.24 );
			let nodeConst95 = ( step( 0.24, nodeVar45 ) * step( nodeVar45, 0.5 ) );
			let nodeConst96 = ( step( 0.5, nodeVar45 ) * step( nodeVar45, 0.78 ) );
			let nodeConst97 = step( 0.78, nodeVar45 );
			let nodeConst82 = floor( ( nodeConst81 * 1.7 ) );
			nodeVar32 = fn5( u32( ( ( ( ( floor( ( ( nodeConst80 + nodeConst82 ) / 4.0 ) ) * 13.0 ) + ( floor( ( ( nodeConst84 + ( nodeConst81 * 3.0 ) ) / 7.0 ) ) * 71.0 ) ) + ( nodeConst81 * 29.0 ) ) + 1700.0 ) ) );
			nodeVar46 = ( ( ( ( ( nodeConst94 * 0.3 ) + ( nodeConst95 * 0.14 ) ) + ( nodeConst96 * 0.16 ) ) + ( nodeConst97 * 0.32 ) ) + ( fract( ( nodeVar32 * 91.0 ) ) * 0.06 ) );
			nodeVar47 = ( ( ( ( nodeConst94 * 0.68 ) + ( nodeConst95 * 0.84 ) ) + ( nodeConst96 * 0.82 ) ) + ( nodeConst97 * 0.66 ) );
			nodeVar101 = ( ( nodeConst98 - nodeVar46 ) / ( nodeVar47 - nodeVar46 ) );
			nodeVar49 = ( ( ( ( nodeConst94 * 1.3 ) + ( nodeConst95 * 0.92 ) ) + ( nodeConst96 * 0.12 ) ) + ( nodeConst97 * 0.8 ) );

			if ( nodeConst83 ) {

				nodeVar438 = 3.2;

			} else {

				nodeVar438 = 3.0;

			}

			let nodeConst99 = ( fract( nodeVar428 ) * nodeVar438 );
			let nodeConst284 = max( step( 0.7, fract( ( nodeVar430 * 43.0 ) ) ), step( ( fract( ( nodeVar430 * 17.0 ) ) * 1.6 ), nodeVar101 ) );
			let nodeConst10 = smoothstep( 18.0, 4.0, length( ( v_positionWorld - render.cameraPosition ) ) );
			nodeVar51 = ( 2.36 + ( fract( ( nodeVar32 * 57.0 ) ) * 0.2 ) );
			let nodeConst102 = max( fwidth( nodeVarying11 ), 0.004 );
			let nodeConst93 = max( fwidth( v_positionWorld.y ), 0.02 );
			let nodeConst92 = step( 0.1, fract( ( nodeVar43 * 17.0 ) ) );
			nodeVar94 = ( ( ( smoothstep( ( nodeVar46 - nodeConst102 ), ( nodeVar46 + nodeConst102 ), nodeConst98 ) * ( 1.0 - smoothstep( ( nodeVar47 - nodeConst102 ), ( nodeVar47 + nodeConst102 ), nodeConst98 ) ) ) * ( smoothstep( ( nodeVar49 - nodeConst93 ), ( nodeVar49 + nodeConst93 ), nodeConst99 ) * ( 1.0 - smoothstep( ( nodeVar51 - nodeConst93 ), ( nodeVar51 + nodeConst93 ), nodeConst99 ) ) ) ) * nodeConst92 );
			nodeVar439 = 1.0;
			nodeVar103 = vec2<f32>( ( ( nodeConst98 - ( ( nodeVar46 + nodeVar47 ) * 0.5 ) ) * 2.9 ), nodeConst99 );
			nodeVar95 = normalize( ( v_positionWorld - render.cameraPosition ) );
			let nodeConst148 = dpdx( v_positionWorld );
			let nodeConst149 = - dpdy( v_positionWorld );
			let nodeConst150 = ( ( nodeConst148 * vec3<f32>( nodeConst149.y ) ) - ( nodeConst149 * vec3<f32>( nodeConst148.y ) ) );
			let nodeConst151 = ( nodeConst80 + nodeConst98 );
			nodeVar96 = min( abs( dot( nodeVar95, normalWorldGeometry ) ), 1.0 );
			nodeVar104 = ( vec2<f32>( ( ( dot( nodeVar95, nodeConst150 ) * sign( ( ( dpdx( nodeConst151 ) * nodeConst149.y ) - ( - dpdy( nodeConst151 ) * nodeConst148.y ) ) ) ) / max( length( nodeConst150 ), 1e-8 ) ), nodeVar95.y ) / vec2<f32>( max( nodeVar96, 0.09 ) ) );
			nodeVar440 = vec4<f32>( nodeVar103, nodeVar104 );
			nodeVar102 = max( ( nodeConst102 * 2.9 ), nodeConst93 );
			nodeVar105 = smoothstep( 0.34, 0.085, nodeVar102 );
			nodeVar441 = vec4<f32>( nodeVar43, nodeVar105, nodeConst282, nodeVar94 );

			if ( ( ( ( nodeVar441.y * nodeVar441.z ) * nodeVar441.w ) > 0.01 ) ) {

				let nodeConst285 = vec2<f32>( ( ( fract( ( nodeVar441.x * 421.0 ) ) * 0.5 ) + 1.22 ), 1.397 );
				nodeVar442 = ( ( nodeConst285 - ( ( nodeVar440.xy - vec2<f32>( 0.0, nodeConst285.y ) ) * sign( nodeVar440.zw ) ) ) / max( abs( nodeVar440.zw ), vec2<f32>( 0.0001, 0.0001 ) ) );
				roomDepth = ( ( fract( ( nodeVar441.x * 167.0 ) ) * 2.24 ) + 1.8 );
				let nodeConst286 = max( min( roomDepth, min( nodeVar442.x, nodeVar442.y ) ), 0.0 );
				roomHit = vec3<f32>( ( nodeVar440.xy + ( nodeVar440.zw * vec2<f32>( nodeConst286 ) ) ), nodeConst286 );
				nodeVar443 = ( roomHit - vec3<f32>( ( fract( ( nodeVar441.x * 73.0 ) ) - 0.5 ), 2.32, ( roomDepth * 0.56 ) ) );
				let nodeConst287 = smoothstep( ( roomDepth - 0.15 ), roomDepth, roomHit.z );
				let nodeConst288 = ( ( fract( ( nodeVar441.x * 433.0 ) ) * 0.41 ) + 0.88 );
				let nodeConst289 = ( nodeVar440.x + ( nodeVar440.z * 0.47 ) );
				nodeVar439 = mix( 1.0, ( ( ( ( ( ( 3.15 / ( dot( nodeVar443, nodeVar443 ) + 0.83 ) ) * 0.87 ) + 0.12 ) * ( 1.0 - max( ( ( smoothstep( 0.12, 0.04, abs( ( roomHit.x - ( ( fract( ( nodeVar441.x * 91.0 ) ) * 1.7 ) - 0.85 ) ) ) ) * nodeConst287 ) * 0.54 ), ( ( smoothstep( ( fract( ( nodeVar441.x * 149.0 ) ) + 1.05 ), 0.87, roomHit.y ) * nodeConst287 ) * 0.72 ) ) ) ) * ( ( smoothstep( 2.59, 2.79, roomHit.y ) * 0.63 ) + 1.0 ) ) * ( 1.0 - ( ( ( ( smoothstep( ( nodeConst288 + 0.1 ), nodeConst288, ( nodeVar440.y + ( nodeVar440.w * 0.47 ) ) ) * step( 0.71, fract( ( nodeVar441.x * 319.0 ) ) ) ) * smoothstep( 0.43, 0.26, abs( ( fract( ( nodeConst289 * 3.9 ) ) - 0.5 ) ) ) ) * smoothstep( 0.86, 0.33, abs( nodeConst289 ) ) ) * 0.79 ) ) ), nodeVar441.y );
				

			}

			let nodeConst139 = ( step( 0.64, fract( ( nodeVar43 * 211.0 ) ) ) * step( mix( nodeVar49, nodeVar51, ( ( fract( ( nodeVar43 * 311.0 ) ) * 0.7 ) + 0.1 ) ), nodeConst99 ) );
			let nodeConst152 = ( nodeVar103 + ( nodeVar104 * vec2<f32>( 0.21 ) ) );
			nodeVar106 = mix( 1.0, smoothstep( nodeVar102, ( - nodeVar102 ), max( ( abs( nodeConst152.x ) - ( ( nodeVar47 - nodeVar46 ) * 1.45 ) ), max( ( nodeVar49 - nodeConst152.y ), ( nodeConst152.y - nodeVar51 ) ) ) ), nodeVar105 );
			nodeVar48 = ( max( ( nodeVar46 - nodeConst98 ), ( nodeConst98 - nodeVar47 ) ) * 2.9 );
			nodeVar52 = max( nodeVar48, max( ( nodeVar49 - nodeConst99 ), ( nodeConst99 - nodeVar51 ) ) );
			let nodeConst140 = max( ( max( ( smoothstep( ( 0.32 - nodeConst102 ), ( 0.32 + nodeConst102 ), nodeVar101 ) * ( 1.0 - smoothstep( ( 0.35 - nodeConst102 ), ( 0.35 + nodeConst102 ), nodeVar101 ) ) ), ( smoothstep( ( 0.65 - nodeConst102 ), ( 0.65 + nodeConst102 ), nodeVar101 ) * ( 1.0 - smoothstep( ( 0.68 - nodeConst102 ), ( 0.68 + nodeConst102 ), nodeVar101 ) ) ) ) * nodeConst95 ), ( max( ( smoothstep( ( 0.485 - nodeConst102 ), ( 0.485 + nodeConst102 ), nodeVar101 ) * ( 1.0 - smoothstep( ( 0.515 - nodeConst102 ), ( 0.515 + nodeConst102 ), nodeVar101 ) ) ), ( smoothstep( ( 1.86 - nodeConst93 ), ( 1.86 + nodeConst93 ), nodeConst99 ) * ( 1.0 - smoothstep( ( 1.92 - nodeConst93 ), ( 1.92 + nodeConst93 ), nodeConst99 ) ) ) ) * max( nodeConst97, nodeConst96 ) ) );
			let nodeConst141 = ( nodeVar101 * 7.0 );
			let nodeConst142 = fwidth( nodeConst141 );
			let nodeConst143 = ( nodeConst99 / 0.5 );
			let nodeConst144 = fwidth( nodeConst143 );
			let nodeConst145 = ( max( mix( ( 1.0 - smoothstep( 0.1, ( nodeConst142 + 0.1 ), abs( ( fract( nodeConst141 ) - 0.5 ) ) ) ), 0.2, smoothstep( 0.25, 0.8, nodeConst142 ) ), mix( ( 1.0 - smoothstep( 0.05, ( nodeConst144 + 0.05 ), abs( ( fract( nodeConst143 ) - 0.5 ) ) ) ), 0.1, smoothstep( 0.25, 0.8, nodeConst144 ) ) ) * nodeConst94 );
			let nodeConst163 = ( smoothstep( ( 0.06 - nodeConst102 ), ( 0.06 + nodeConst102 ), nodeConst98 ) * ( 1.0 - smoothstep( ( 0.94 - nodeConst102 ), ( 0.94 + nodeConst102 ), nodeConst98 ) ) );
			let nodeConst164 = ( nodeConst96 * nodeConst92 );
			let nodeConst166 = ( ( nodeConst163 * ( smoothstep( ( 0.14 - nodeConst93 ), ( 0.14 + nodeConst93 ), nodeConst99 ) * ( 1.0 - smoothstep( ( 1.06 - nodeConst93 ), ( 1.06 + nodeConst93 ), nodeConst99 ) ) ) ) * nodeConst164 );
			let nodeConst167 = ( nodeConst98 * 26.0 );
			let nodeConst168 = fwidth( nodeConst167 );
			let nodeConst165 = step( 0.45, fract( ( nodeVar32 * 83.0 ) ) );
			let nodeConst169 = max( max( mix( ( 1.0 - smoothstep( 0.12, ( nodeConst168 + 0.12 ), abs( ( fract( nodeConst167 ) - 0.5 ) ) ) ), 0.24, smoothstep( 0.25, 0.8, nodeConst168 ) ), ( smoothstep( ( 0.98 - nodeConst93 ), ( 0.98 + nodeConst93 ), nodeConst99 ) * ( 1.0 - smoothstep( ( 1.06 - nodeConst93 ), ( 1.06 + nodeConst93 ), nodeConst99 ) ) ) ), nodeConst165 );
			let nodeConst172 = ( nodeConst102 * 6.0 );
			let nodeConst173 = fract( ( nodeConst98 * 6.0 ) );
			let nodeConst170 = fract( ( ( nodeVar43 * 77.0 ) + ( floor( ( nodeConst98 * 6.0 ) ) * 0.37 ) ) );
			let nodeConst174 = ( 1.02 - ( nodeConst170 * 0.6 ) );
			let nodeConst175 = ( ( ( ( ( ( smoothstep( ( 0.1 - nodeConst172 ), ( 0.1 + nodeConst172 ), nodeConst173 ) * ( 1.0 - smoothstep( ( 0.9 - nodeConst172 ), ( 0.9 + nodeConst172 ), nodeConst173 ) ) ) * ( smoothstep( ( nodeConst174 - nodeConst93 ), ( nodeConst174 + nodeConst93 ), nodeConst99 ) * ( 1.0 - smoothstep( ( 1.12 - nodeConst93 ), ( 1.12 + nodeConst93 ), nodeConst99 ) ) ) ) * step( 0.45, fract( ( nodeConst170 * 13.0 ) ) ) ) * step( 0.5, fract( ( nodeVar43 * 173.0 ) ) ) ) * nodeConst163 ) * nodeConst164 );
			nodeVar444 = vec3<f32>( 0.0, 0.0, 0.0 );

			if ( ( nodeConst5.x > nodeConst5.z ) ) {

				nodeVar445 = v_positionWorld.z;

			} else {

				nodeVar445 = v_positionWorld.x;

			}

			nodeVar446 = vec4<f32>( nodeVar445, v_positionWorld.y, nodeConst99, nodeConst93 );
			let nodeConst119 = ( nodeVar445 / 26.0 );
			nodeVar64 = ( ( fract( ( nodeConst119 + ( cos( ( nodeConst119 * 2.3 ) ) * 0.16 ) ) ) - 0.5 ) * 26.0 );
			let nodeConst118 = ( max( fwidth( nodeVar445 ), 0.02 ) * 0.5 );
			nodeVar447 = vec4<f32>( nodeVar64, nodeConst118, nodeVar94, nodeVar430 );
			let nodeConst89 = ( ( v_positionWorld.xz - ( normalWorldGeometry.xz * vec2<f32>( 0.7 ) ) ) / vec2<f32>( 26.0 ) );
			let nodeConst90 = floor( vec2<f32>( ( nodeConst89.x + ( cos( ( nodeConst89.x * 2.3 ) ) * 0.16 ) ), ( nodeConst89.y + ( cos( ( nodeConst89.y * 2.3 ) ) * 0.16 ) ) ) );
			nodeVar40 = fn5( u32( ( ( ( ( nodeConst90.x + 400.0 ) * 131.0 ) + ( nodeConst90.y + 400.0 ) ) + 5200.0 ) ) );
			nodeVar56 = smoothstep( 0.07, 0.17, nodeConst102 );
			let nodeConst120 = ( smoothstep( ( 12.2 - nodeConst118 ), ( 12.2 + nodeConst118 ), abs( nodeVar64 ) ) * nodeVar56 );
			nodeVar448 = vec2<f32>( nodeVar40, nodeConst120 );

			if ( ( nodeVar56 > 0.0 ) ) {

				nodeVar449 = fn5( u32( ( ( ( ( ( floor( ( nodeVar446.x / 11.0 ) ) + 400.0 ) * 7.0 ) + ( floor( ( nodeVar446.y / 9.0 ) ) * 983.0 ) ) + floor( ( nodeVar448.x * 97.0 ) ) ) + 3700.0 ) ) );

				if ( ( fract( ( nodeVar449 * 23.0 ) ) < 0.78 ) ) {

					nodeVar450 = vec3<f32>( 1.0, 0.58, 0.27 );

				} else {

					nodeVar450 = vec3<f32>( 0.7, 0.86, 1.0 );

				}

				let nodeConst290 = ( ( fract( ( nodeVar448.x * 13.0 ) ) - 0.5 ) * 13.0 );
				let nodeConst291 = ( nodeConst290 - 0.9 );
				let nodeConst292 = ( nodeConst290 + 0.9 );
				let nodeConst293 = fract( ( nodeVar448.x * 67.0 ) );

				if ( ( ( nodeConst293 * 4.0 ) > 3.0 ) ) {

					nodeVar451 = vec3<f32>( 1.0, 0.2, 0.5 );

				} else {


					if ( ( ( nodeConst293 * 4.0 ) > 2.0 ) ) {

						nodeVar452 = vec3<f32>( 1.0, 0.55, 0.12 );

					} else {


						if ( ( ( nodeConst293 * 4.0 ) > 1.0 ) ) {

							nodeVar453 = vec3<f32>( 0.1, 0.95, 0.72 );

						} else {

							nodeVar453 = vec3<f32>( 1.0, 0.1, 0.05 );

						}

						nodeVar452 = nodeVar453;

					}

					nodeVar451 = nodeVar452;

				}

				let nodeConst294 = ( nodeVar446.w / 1.7 );
				let nodeConst295 = ( fract( ( ( nodeVar446.y / 74.0 ) + fract( ( nodeVar448.x * 83.0 ) ) ) ) * 74.0 );
				let nodeConst296 = fract( ( nodeConst295 / 1.7 ) );
				let nodeConst297 = ( ( ( fract( ( nodeVar448.x * 47.0 ) ) * 13.0 ) + 15.0 ) + 8.0 );
				nodeVar444 = ( mix( mix( ( ( ( ( nodeVar450 * vec3<f32>( ( step( 0.52, nodeVar449 ) * step( 0.3, fract( ( nodeVar447.w * 131.0 ) ) ) ) ) ) * vec3<f32>( nodeVar447.z ) ) * vec3<f32>( ( ( fract( ( nodeVar449 * 57.0 ) ) * 0.5 ) + 0.5 ) ) ) * vec3<f32>( 0.85 ) ), ( mix( vec3<f32>( 1.0, 0.66, 0.36 ), vec3<f32>( 0.72, 1.0, 0.82 ), step( 0.6, fract( ( nodeVar448.x * 19.0 ) ) ) ) * vec3<f32>( 0.62 ) ), ( ( ( ( smoothstep( ( nodeConst291 - nodeVar447.y ), ( nodeConst291 + nodeVar447.y ), nodeVar447.x ) * ( 1.0 - smoothstep( ( nodeConst292 - nodeVar447.y ), ( nodeConst292 + nodeVar447.y ), nodeVar447.x ) ) ) * step( 0.5, fract( ( nodeVar448.x * 71.0 ) ) ) ) * step( 0.3, fn5( u32( ( ( floor( ( ( nodeVar446.y / 38.0 ) + fract( ( nodeVar448.x * 5.0 ) ) ) ) + ( floor( ( nodeVar448.x * 977.0 ) ) * 41.0 ) ) + 60.0 ) ) ) ) ) * ( smoothstep( ( 0.5 - nodeVar446.w ), ( 0.5 + nodeVar446.w ), nodeVar446.z ) * ( 1.0 - smoothstep( ( 2.3 - nodeVar446.w ), ( 2.3 + nodeVar446.w ), nodeVar446.z ) ) ) ) ), ( ( nodeVar451 * vec3<f32>( ( ( ( smoothstep( ( 0.14 - nodeConst294 ), ( 0.14 + nodeConst294 ), nodeConst296 ) * ( 1.0 - smoothstep( ( 0.86 - nodeConst294 ), ( 0.86 + nodeConst294 ), nodeConst296 ) ) ) * 0.75 ) + 0.25 ) ) ) * vec3<f32>( 0.8 ) ), ( ( ( smoothstep( ( 10.1 - nodeVar447.y ), ( 10.1 + nodeVar447.y ), nodeVar447.x ) * ( 1.0 - smoothstep( ( 11.7 - nodeVar447.y ), ( 11.7 + nodeVar447.y ), nodeVar447.x ) ) ) * ( smoothstep( ( 8.0 - nodeVar446.w ), ( 8.0 + nodeVar446.w ), nodeConst295 ) * ( 1.0 - smoothstep( ( nodeConst297 - nodeVar446.w ), ( nodeConst297 + nodeVar446.w ), nodeConst295 ) ) ) ) * step( 0.74, fract( ( nodeVar448.x * 29.0 ) ) ) ) ) * vec3<f32>( ( 1.0 - nodeVar448.y ) ) );
				

			}

			nodeVar426 = mix( ( ( ( ( ( ( ( nodeVar427 * vec3<f32>( ( ( ( ( fract( ( nodeVar430 * 23.0 ) ) * fract( ( nodeVar430 * 23.0 ) ) ) * 1.9 ) + 0.35 ) * nodeConst282 ) ) ) * mix( vec3<f32>( 1.0, 1.0, 1.0 ), ( ( nodeVar433 * vec3<f32>( 1.6 ) ) + vec3<f32>( 0.25 ) ), step( 0.7, fract( ( nodeVar430 * 43.0 ) ) ) ) ) * vec3<f32>( mix( 1.0, 0.3, step( ( fract( ( nodeVar430 * 17.0 ) ) * 1.6 ), nodeVar101 ) ) ) ) * vec3<f32>( mix( 1.0, ( ( ( ( ( cos( ( ( nodeVar101 * ( ( fract( ( nodeVar430 * 67.0 ) ) * 16.0 ) + 30.0 ) ) + ( cos( ( ( nodeVar101 * 9.0 ) + ( fract( ( nodeVar430 * 71.0 ) ) * 6.0 ) ) ) * 1.6 ) ) ) * 0.5 ) + 0.5 ) * 0.62 ) + 0.38 ) * ( ( smoothstep( ( nodeVar49 - 0.1 ), ( nodeVar49 + 0.45 ), nodeConst99 ) * 0.4 ) + 0.6 ) ), ( nodeConst284 * nodeConst10 ) ) ) ) * vec3<f32>( mix( 0.45, 1.3, smoothstep( nodeVar49, nodeVar51, nodeConst99 ) ) ) ) * vec3<f32>( ( ( nodeVar94 * ( mix( nodeVar439, 0.78, max( nodeConst284, nodeConst139 ) ) * ( ( nodeVar106 * 0.87 ) + 0.09 ) ) ) + ( ( ( smoothstep( 0.32, -0.015, nodeVar52 ) * ( 1.0 - nodeVar94 ) ) * 0.093 ) * nodeConst92 ) ) ) ) * vec3<f32>( ( ( ( 1.0 - max( nodeConst140, ( nodeConst145 * 0.8 ) ) ) * ( 1.0 - ( nodeConst166 * nodeConst169 ) ) ) * ( 1.0 - nodeConst175 ) ) ) ), nodeVar444, nodeVar56 );

		} else {


			if ( ( nodeConst122 || nodeConst123 ) ) {

				nodeVar454 = vec3<f32>( 0.0, 0.0, 0.0 );

			} else {


				if ( ( nodeConst3 == 25.0 ) ) {

					let nodeConst80 = floor( nodeVarying11 );

					if ( nodeConst78 ) {

						nodeVar457 = nodeVarying9;

					} else {

						nodeVar457 = nodeConst3;

					}

					let nodeConst83 = ( nodeVar457 > 79.5 );

					if ( nodeConst83 ) {

						nodeVar456 = ( v_positionWorld.y / 3.2 );

					} else {

						nodeVar456 = ( ( v_positionWorld.y / 3.0 ) - ( ( nodeVar457 - 64.0 ) / 12.0 ) );

					}

					let nodeConst84 = floor( nodeVar456 );
					let nodeConst79 = ( nodeVarying10 * vec4<f32>( 255.0 ) );
					let nodeConst81 = floor( ( nodeConst79.w + 0.5 ) );
					let nodeConst298 = fn5( u32( ( ( ( floor( ( nodeConst80 / 2.0 ) ) + ( nodeConst84 * 29.0 ) ) + ( nodeConst81 * 53.0 ) ) + 7.0 ) ) );
					let nodeConst299 = fn5( u32( ( nodeConst298 * 377.0 ) ) );

					if ( ( nodeConst5.x > nodeConst5.z ) ) {

						nodeVar458 = v_positionWorld.z;

					} else {

						nodeVar458 = v_positionWorld.x;

					}

					let nodeConst300 = fn5( u32( ( ( ( floor( ( nodeVar458 / 3.2 ) ) + 9000.0 ) + ( floor( ( v_positionWorld.y / 3.8 ) ) * 37.0 ) ) + ( nodeConst81 * 13.0 ) ) ) );
					let nodeConst257 = ( nodeVar458 / 1.6 );
					let nodeConst258 = fwidth( nodeConst257 );
					let nodeConst259 = ( step( 0.1, fract( ( v_positionWorld.y / 3.8 ) ) ) * ( 1.0 - ( ( 1.0 - smoothstep( ( 0.08 * 0.5 ), ( nodeConst258 + 0.04 ), abs( ( fract( ( nodeConst257 - 0.5 ) ) - 0.5 ) ) ) ) * ( 1.0 - smoothstep( 0.12, 0.5, nodeConst258 ) ) ) ) );

					if ( ( ( nodeConst3 == 25.0 ) && ( ! nodeConst6 ) ) ) {

						nodeVar459 = 1.0;

					} else {

						nodeVar459 = 0.0;

					}

					let nodeConst301 = fract( ( v_positionWorld.y / 3.8 ) );
					let nodeConst302 = ( ( smoothstep( 0.1, 0.9, nodeConst301 ) * 0.5 ) + 0.12 );
					let nodeConst303 = fract( ( nodeVar458 / 3.2 ) );
					let nodeConst304 = fract( ( nodeConst303 * 2.0 ) );
					let nodeConst256 = smoothstep( 40.0, 220.0, length( ( v_positionWorld - render.cameraPosition ) ) );
					nodeVar455 = ( ( ( ( mix( mix( vec3<f32>( 1.0, 0.5, 0.2 ), vec3<f32>( 1.0, 0.7, 0.4 ), nodeConst299 ), vec3<f32>( 0.6, 0.85, 1.0 ), step( 0.84, fn5( u32( ( nodeConst298 * 911.0 ) ) ) ) ) * vec3<f32>( ( ( nodeConst299 * 1.5 ) + 0.7 ) ) ) * vec3<f32>( ( ( step( 0.88, nodeConst300 ) * nodeConst259 ) * nodeVar459 ) ) ) * vec3<f32>( 0.55 ) ) * mix( mix( ( mix( mix( vec3<f32>( nodeConst302 ), ( ( mix( vec3<f32>( 0.3, 0.22, 0.16 ), vec3<f32>( 0.5, 0.42, 0.32 ), fn5( u32( ( ( floor( ( nodeVar458 / 0.16 ) ) + ( floor( ( nodeConst301 * 9.0 ) ) * 71.0 ) ) + ( nodeConst300 * 997.0 ) ) ) ) ) * vec3<f32>( step( 0.12, fract( ( nodeConst301 * 9.0 ) ) ) ) ) * vec3<f32>( ( nodeConst302 + 0.15 ) ) ), ( ( smoothstep( ( 0.38 - 0.01 ), ( 0.38 + 0.01 ), nodeConst301 ) * ( 1.0 - smoothstep( ( 0.74 - 0.01 ), ( 0.74 + 0.01 ), nodeConst301 ) ) ) * ( smoothstep( ( 0.06 - 0.01 ), ( 0.06 + 0.01 ), nodeConst303 ) * ( 1.0 - smoothstep( ( 0.5 - 0.01 ), ( 0.5 + 0.01 ), nodeConst303 ) ) ) ) ), vec3<f32>( 0.035, 0.04, 0.05 ), max( ( ( smoothstep( ( 0.1 - 0.008 ), ( 0.1 + 0.008 ), nodeConst301 ) * ( 1.0 - smoothstep( ( 0.3 - 0.008 ), ( 0.3 + 0.008 ), nodeConst301 ) ) ) * ( smoothstep( ( 0.16 - 0.01 ), ( 0.16 + 0.01 ), nodeConst303 ) * ( 1.0 - smoothstep( ( 0.84 - 0.01 ), ( 0.84 + 0.01 ), nodeConst303 ) ) ) ), ( ( smoothstep( ( 0.3 - 0.008 ), ( 0.3 + 0.008 ), nodeConst301 ) * ( 1.0 - smoothstep( ( 0.44 - 0.008 ), ( 0.44 + 0.008 ), nodeConst301 ) ) ) * max( ( smoothstep( ( 0.24 - 0.01 ), ( 0.24 + 0.01 ), nodeConst303 ) * ( 1.0 - smoothstep( ( 0.36 - 0.01 ), ( 0.36 + 0.01 ), nodeConst303 ) ) ), ( smoothstep( ( 0.62 - 0.01 ), ( 0.62 + 0.01 ), nodeConst303 ) * ( 1.0 - smoothstep( ( 0.74 - 0.01 ), ( 0.74 + 0.01 ), nodeConst303 ) ) ) ) ) ) ) + vec3<f32>( ( ( ( smoothstep( ( 0.8 - 0.012 ), ( 0.8 + 0.012 ), nodeConst301 ) * ( 1.0 - smoothstep( ( 0.84 - 0.012 ), ( 0.84 + 0.012 ), nodeConst301 ) ) ) * ( smoothstep( ( 0.12 - 0.03 ), ( 0.12 + 0.03 ), nodeConst304 ) * ( 1.0 - smoothstep( ( 0.88 - 0.03 ), ( 0.88 + 0.03 ), nodeConst304 ) ) ) ) * 1.7 ) ) ), ( ( vec3<f32>( 0.62, 0.5, 0.34 ) * vec3<f32>( mix( 0.72, 1.0, step( 0.3, fract( ( v_positionWorld.y / 0.09 ) ) ) ) ) ) * vec3<f32>( ( ( nodeConst301 * 0.35 ) + 0.55 ) ) ), step( 0.66, fn5( u32( ( nodeConst300 * 613.0 ) ) ) ) ), vec3<f32>( 1.0, 1.0, 1.0 ), nodeConst256 ) );

				} else {

					let nodeConst188 = ( nodeConst3 == 24.0 );

					if ( nodeConst188 ) {

						let nodeConst79 = ( nodeVarying10 * vec4<f32>( 255.0 ) );
						nodeVar119 = vec4<f32>( ( nodeUniform5.value[ i32( floor( ( nodeConst79.y + 0.5 ) ) ) ].xyz * vec3<f32>( 0.45 ) ), 0.0 );
						let nodeConst189 = floor( ( nodeConst79.w / 4.0 ) );

						if ( ( ( ( ( nodeConst3 == 24.0 ) && ( ! nodeConst6 ) ) && ( nodeConst189 > 0.5 ) ) && ( nodeConst189 < 31.5 ) ) ) {

							nodeVar461 = 1.0;

						} else {

							nodeVar461 = 0.0;

						}

						let nodeConst190 = floor( ( nodeConst79.z / 4.0 ) );
						let nodeConst191 = ( ( ( nodeConst79.z - ( nodeConst190 * 4.0 ) ) - 1.0 ) * 0.5 );
						let nodeConst192 = ( nodeConst189 > 31.5 );

						if ( nodeConst192 ) {

							nodeVar462 = 32.0;

						} else {

							nodeVar462 = 0.0;

						}

						let nodeConst193 = max( ( ( nodeConst189 - nodeVar462 ) / 6.0 ), 1.0 );
						let nodeConst194 = ( nodeConst193 * 3.4 );
						let nodeConst195 = max( floor( ( ( nodeConst194 / 2.7 ) + 0.5 ) ), 1.0 );
						let nodeConst196 = ( clamp( nodeConst191, 0.0, 0.9999 ) * nodeConst195 );
						let nodeConst197 = ( nodeConst194 / nodeConst195 );
						let nodeConst198 = ( fract( nodeConst196 ) * nodeConst197 );
						let nodeConst199 = ( ( ( nodeConst79.w - ( nodeConst189 * 4.0 ) ) - 1.0 ) * 0.5 );
						let nodeConst200 = ( nodeConst199 * 3.4 );

						if ( ( ( nodeVar461 * ( ( step( 0.11, nodeConst198 ) * step( nodeConst198, ( nodeConst197 - 0.11 ) ) ) * step( nodeConst200, 2.85 ) ) ) > 0.5 ) ) {

							let nodeConst201 = ( ( ( nodeConst190 * 11.0 ) + ( floor( nodeConst196 ) * 3.0 ) ) + tsl_mod_float( nodeConst190, 7.0 ) );

							if ( ( fn5( u32( ( nodeConst201 + 4.0 ) ) ) > 0.25 ) ) {

								let nodeConst202 = fn5( u32( ( nodeConst201 + 9.0 ) ) );

								if ( ( nodeConst202 < 0.3 ) ) {

									nodeVar463 = vec3<f32>( 0.13, 0.17, 0.145 );

								} else {


									if ( ( nodeConst202 < 0.5 ) ) {

										nodeVar464 = vec3<f32>( 0.22, 0.1, 0.065 );

									} else {


										if ( ( nodeConst202 < 0.72 ) ) {

											nodeVar465 = vec3<f32>( 0.12, 0.15, 0.185 );

										} else {

											nodeVar465 = vec3<f32>( 0.25, 0.245, 0.225 );

										}

										nodeVar464 = nodeVar465;

									}

									nodeVar463 = nodeVar464;

								}


								if ( nodeConst6 ) {

									nodeVar466 = v_positionWorld.xz;

								} else {


									if ( ( nodeConst5.x > nodeConst5.z ) ) {

										nodeVar467 = v_positionWorld.z;

									} else {

										nodeVar467 = v_positionWorld.x;

									}

									nodeVar466 = vec2<f32>( nodeVar467, v_positionWorld.y );

								}

								let nodeConst7 = vec2<f32>( ( ( nodeVar466.x * 0.81 ) - ( nodeVar466.y * 0.59 ) ), ( ( nodeVar466.x * 0.59 ) + ( nodeVar466.y * 0.81 ) ) );
								nodeVar4 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 0.13 ) ) + vec2<f32>( 0.31, 0.17 ) ) );
								nodeVar3 = textureSample( nodeUniform0, nodeUniform0_sampler, ( nodeConst7 * vec2<f32>( 0.021 ) ) );
								let nodeConst203 = ( ( nodeVar4.x * 0.6 ) + ( nodeVar3.y * 0.4 ) );
								let nodeConst204 = smoothstep( 0.35, 0.75, ( ( nodeConst203 * 0.75 ) + ( smoothstep( 0.9, 0.05, nodeConst200 ) * 0.45 ) ) );

								if ( nodeConst188 ) {

									let nodeConst205 = ( ( ( nodeConst198 - ( nodeConst197 * 0.5 ) ) / 0.5 ) + 1.0 );
									let nodeConst206 = floor( ( fn5( u32( ( ( ( nodeConst201 * 5.0 ) + ( floor( nodeConst205 ) * 3.0 ) ) + 200.0 ) ) ) * 7.99 ) );
									let nodeConst207 = ( ( ( nodeConst200 - 1.55 ) / 0.5 ) + 0.5 );
									nodeVar468 = vec2<f32>( ( ( tsl_mod_float( nodeConst206, 4.0 ) + fract( nodeConst205 ) ) / 4.0 ), ( 1.0 - ( ( ( floor( ( nodeConst206 / 4.0 ) ) + 8.0 ) + ( 1.0 - nodeConst207 ) ) / 10.0 ) ) );

								} else {


									if ( ( nodeConst193 < 1.45 ) ) {

										nodeVar469 = 1.0;

									} else {


										if ( ( nodeConst193 < 2.4 ) ) {

											nodeVar470 = 2.0;

										} else {

											nodeVar470 = 4.0;

										}

										nodeVar469 = nodeVar470;

									}


									if ( nodeConst192 ) {

										nodeVar471 = ( 1.0 - nodeConst199 );

									} else {

										nodeVar471 = nodeConst191;

									}

									let nodeConst208 = ( clamp( nodeVar471, 0.0, 0.999 ) * nodeVar469 );
									let nodeConst209 = floor( nodeConst208 );

									if ( nodeConst192 ) {

										let nodeConst210 = ( nodeConst193 / nodeVar469 );
										let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
										nodeVar472 = ( ( ( nodeConst191 - 0.5 ) / nodeConst211 ) + 0.5 );

									} else {

										let nodeConst210 = ( nodeConst193 / nodeVar469 );
										let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
										let nodeConst212 = ( ( ( ( fract( nodeConst208 ) - 0.5 ) * nodeConst210 ) / nodeConst211 ) + 0.5 );
										nodeVar472 = nodeConst212;

									}


									if ( nodeConst192 ) {

										let nodeConst210 = ( nodeConst193 / nodeVar469 );
										let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
										let nodeConst212 = ( ( ( ( fract( nodeConst208 ) - 0.5 ) * nodeConst210 ) / nodeConst211 ) + 0.5 );
										nodeVar473 = ( 1.0 - nodeConst212 );

									} else {

										let nodeConst210 = ( nodeConst193 / nodeVar469 );
										let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
										nodeVar473 = ( ( ( nodeConst199 - 0.5 ) / nodeConst211 ) + 0.5 );

									}

									nodeVar468 = vec2<f32>( ( ( ( ( 4.0 - nodeVar469 ) + nodeConst209 ) + nodeVar472 ) / 4.0 ), ( 1.0 - ( ( tsl_mod_float( nodeConst190, 8.0 ) + ( 1.0 - nodeVar473 ) ) / 10.0 ) ) );

								}

								nodeVar133 = textureSample( nodeUniform6, nodeUniform6_sampler, nodeVar468 );

								if ( nodeConst188 ) {

									let nodeConst205 = ( ( ( nodeConst198 - ( nodeConst197 * 0.5 ) ) / 0.5 ) + 1.0 );
									let nodeConst207 = ( ( ( nodeConst200 - 1.55 ) / 0.5 ) + 0.5 );
									nodeVar474 = ( ( ( ( step( 0.0, nodeConst205 ) * step( nodeConst205, 1.999 ) ) * step( abs( ( fract( nodeConst205 ) - 0.5 ) ), 0.44 ) ) * step( 0.0, nodeConst207 ) ) * step( nodeConst207, 1.0 ) );

								} else {


									if ( nodeConst192 ) {


										if ( ( nodeConst193 < 1.45 ) ) {

											nodeVar476 = 1.0;

										} else {


											if ( ( nodeConst193 < 2.4 ) ) {

												nodeVar477 = 2.0;

											} else {

												nodeVar477 = 4.0;

											}

											nodeVar476 = nodeVar477;

										}

										let nodeConst210 = ( nodeConst193 / nodeVar476 );
										let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
										nodeVar475 = ( ( ( nodeConst191 - 0.5 ) / nodeConst211 ) + 0.5 );

									} else {


										if ( nodeConst192 ) {

											nodeVar478 = ( 1.0 - nodeConst199 );

										} else {

											nodeVar478 = nodeConst191;

										}


										if ( ( nodeConst193 < 1.45 ) ) {

											nodeVar479 = 1.0;

										} else {


											if ( ( nodeConst193 < 2.4 ) ) {

												nodeVar480 = 2.0;

											} else {

												nodeVar480 = 4.0;

											}

											nodeVar479 = nodeVar480;

										}

										let nodeConst208 = ( clamp( nodeVar478, 0.0, 0.999 ) * nodeVar479 );
										let nodeConst210 = ( nodeConst193 / nodeVar479 );
										let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
										let nodeConst212 = ( ( ( ( fract( nodeConst208 ) - 0.5 ) * nodeConst210 ) / nodeConst211 ) + 0.5 );
										nodeVar475 = nodeConst212;

									}


									if ( nodeConst192 ) {


										if ( nodeConst192 ) {

											nodeVar482 = ( 1.0 - nodeConst199 );

										} else {

											nodeVar482 = nodeConst191;

										}


										if ( ( nodeConst193 < 1.45 ) ) {

											nodeVar483 = 1.0;

										} else {


											if ( ( nodeConst193 < 2.4 ) ) {

												nodeVar484 = 2.0;

											} else {

												nodeVar484 = 4.0;

											}

											nodeVar483 = nodeVar484;

										}

										let nodeConst208 = ( clamp( nodeVar482, 0.0, 0.999 ) * nodeVar483 );
										let nodeConst210 = ( nodeConst193 / nodeVar483 );
										let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
										let nodeConst212 = ( ( ( ( fract( nodeConst208 ) - 0.5 ) * nodeConst210 ) / nodeConst211 ) + 0.5 );
										nodeVar481 = ( 1.0 - nodeConst212 );

									} else {


										if ( ( nodeConst193 < 1.45 ) ) {

											nodeVar485 = 1.0;

										} else {


											if ( ( nodeConst193 < 2.4 ) ) {

												nodeVar486 = 2.0;

											} else {

												nodeVar486 = 4.0;

											}

											nodeVar485 = nodeVar486;

										}

										let nodeConst210 = ( nodeConst193 / nodeVar485 );
										let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
										nodeVar481 = ( ( ( nodeConst199 - 0.5 ) / nodeConst211 ) + 0.5 );

									}

									nodeVar474 = ( ( ( ( step( 0.0, nodeVar475 ) * step( nodeVar475, 1.0 ) ) * step( 0.0, nodeVar481 ) ) * step( nodeVar481, 1.0 ) ) * step( 0.5, nodeConst189 ) );

								}

								let nodeConst213 = ( nodeVar133.x * nodeVar474 );
								let nodeConst214 = fract( ( nodeConst200 / 0.115 ) );

								if ( ( nodeConst5.x > nodeConst5.z ) ) {

									nodeVar487 = v_positionWorld.z;

								} else {

									nodeVar487 = v_positionWorld.x;

								}

								let nodeConst215 = smoothstep( 0.09, 0.025, max( fwidth( nodeVar487 ), fwidth( v_positionWorld.y ) ) );
								nodeVar8 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 0.37 ) ) + vec2<f32>( 0.53, 0.29 ) ) );
								let nodeConst9 = smoothstep( 45.0, 6.0, length( ( v_positionWorld - render.cameraPosition ) ) );
								nodeVar9 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 1.9 ) ) + vec2<f32>( 0.17, 0.71 ) ) );
								let nodeConst10 = smoothstep( 18.0, 4.0, length( ( v_positionWorld - render.cameraPosition ) ) );
								let nodeConst11 = smoothstep( 0.4, 0.68, ( ( ( nodeVar3.x * 0.6 ) + ( nodeVar4.x * 0.4 ) ) + ( ( ( ( nodeVar8.y - 0.5 ) * nodeConst9 ) + ( ( nodeVar9.x - 0.5 ) * nodeConst10 ) ) * 0.2 ) ) );
								nodeVar119 = vec4<f32>( ( mix( ( mix( mix( nodeVar463, mix( vec3<f32>( 0.15, 0.06, 0.028 ), vec3<f32>( 0.24, 0.11, 0.045 ), nodeConst203 ), ( nodeConst204 * 0.85 ) ), vec3<f32>( 0.42, 0.39, 0.31 ), ( ( nodeConst213 * 0.75 ) * ( 1.0 - ( nodeConst204 * 0.8 ) ) ) ) * vec3<f32>( mix( 0.86, mix( 0.55, 1.12, ( smoothstep( 0.05, 0.5, nodeConst214 ) * smoothstep( 1.0, 0.8, nodeConst214 ) ) ), nodeConst215 ) ) ), vec3<f32>( 0.05, 0.048, 0.045 ), step( nodeConst200, 0.13 ) ) * vec3<f32>( ( 1.0 - ( nodeConst11 * 0.45 ) ) ) ), 0.0 );
								

							} else {

								let nodeConst216 = ( fn5( u32( ( nodeConst201 + 12.0 ) ) ) + 2.1 );
								let nodeConst217 = normalize( ( v_positionWorld - render.cameraPosition ) );
								let nodeConst218 = max( ( - dot( nodeConst217, normalWorldGeometry ) ), 0.06 );
								let nodeConst219 = ( nodeConst216 / nodeConst218 );
								let nodeConst220 = dot( nodeConst217, vec3<f32>( normalWorldGeometry.z, 0.0, ( - normalWorldGeometry.x ) ) );

								if ( ( nodeConst220 > 0.0 ) ) {

									nodeVar489 = ( ( nodeConst197 - 0.11 ) - nodeConst198 );

								} else {

									nodeVar489 = ( nodeConst198 - 0.11 );

								}

								let nodeConst221 = ( nodeVar489 / max( abs( nodeConst220 ), 0.001 ) );

								if ( ( nodeConst217.y > 0.0 ) ) {

									nodeVar490 = ( 2.85 - nodeConst200 );

								} else {

									nodeVar490 = nodeConst200;

								}

								let nodeConst222 = ( nodeVar490 / max( abs( nodeConst217.y ), 0.001 ) );

								if ( ( nodeConst219 < min( nodeConst221, nodeConst222 ) ) ) {

									let nodeConst223 = min( nodeConst219, min( nodeConst221, nodeConst222 ) );
									let nodeConst224 = vec3<f32>( ( nodeConst198 + ( nodeConst220 * nodeConst223 ) ), ( nodeConst200 + ( nodeConst217.y * nodeConst223 ) ), ( nodeConst218 * nodeConst223 ) );
									let nodeConst225 = ( nodeConst224.y / 0.42 );
									let nodeConst226 = ( fract( nodeConst225 ) - 0.1 );
									let nodeConst227 = floor( nodeConst225 );
									let nodeConst228 = ( ( nodeConst224.x / 0.17 ) + ( fn5( u32( ( nodeConst227 + nodeConst201 ) ) ) * 3.0 ) );
									let nodeConst229 = fn5( u32( ( ( ( floor( ( nodeConst228 / 3.4 ) ) + ( nodeConst227 * 57.0 ) ) + ( nodeConst201 * 7.0 ) ) + 1000.0 ) ) );
									let nodeConst230 = fn5( u32( ( nodeConst229 * 977.0 ) ) );

									if ( ( nodeConst230 < 0.4 ) ) {

										nodeVar491 = vec3<f32>( 0.34, 0.09, 0.05 );

									} else {


										if ( ( nodeConst230 < 0.55 ) ) {

											nodeVar492 = vec3<f32>( 0.4, 0.27, 0.08 );

										} else {


											if ( ( nodeConst230 < 0.72 ) ) {

												nodeVar493 = vec3<f32>( 0.12, 0.2, 0.12 );

											} else {


												if ( ( nodeConst230 < 0.88 ) ) {

													nodeVar494 = vec3<f32>( 0.42, 0.36, 0.25 );

												} else {

													nodeVar494 = vec3<f32>( 0.1, 0.17, 0.22 );

												}

												nodeVar493 = nodeVar494;

											}

											nodeVar492 = nodeVar493;

										}

										nodeVar491 = nodeVar492;

									}

									let nodeConst231 = abs( ( fract( nodeConst228 ) - 0.5 ) );

									if ( ( nodeConst5.x > nodeConst5.z ) ) {

										nodeVar495 = v_positionWorld.z;

									} else {

										nodeVar495 = v_positionWorld.x;

									}

									let nodeConst215 = smoothstep( 0.09, 0.025, max( fwidth( nodeVar495 ), fwidth( v_positionWorld.y ) ) );
									nodeVar488 = mix( vec3<f32>( 0.14, 0.095, 0.06 ), mix( mix( ( vec3<f32>( 0.1, 0.068, 0.042 ) * vec3<f32>( ( ( smoothstep( 0.9, 0.2, nodeConst226 ) * 0.7 ) + 0.45 ) ) ), ( ( nodeVar491 * vec3<f32>( 0.75 ) ) * vec3<f32>( ( ( nodeConst231 * -1.1 ) + 1.15 ) ) ), ( ( ( ( ( step( 0.0, nodeConst226 ) * step( nodeConst226, ( ( ( nodeConst229 * 0.4 ) + 0.34 ) - ( ( ( nodeConst231 * nodeConst231 ) * nodeConst231 ) * 1.6 ) ) ) ) * step( nodeConst231, ( ( nodeConst229 * 0.12 ) + 0.32 ) ) ) * step( 0.2, nodeConst230 ) ) * step( 0.07, fn5( u32( ( ( floor( nodeConst228 ) + ( nodeConst227 * 31.0 ) ) + nodeConst201 ) ) ) ) ) * step( 0.5, nodeConst227 ) ) ), vec3<f32>( 0.17, 0.1, 0.05 ), step( nodeConst226, 0.0 ) ), nodeConst215 );

								} else {


									if ( ( nodeConst221 < nodeConst222 ) ) {

										nodeVar496 = vec3<f32>( 0.2, 0.17, 0.125 );

									} else {


										if ( ( nodeConst217.y > 0.0 ) ) {

											nodeVar497 = vec3<f32>( 0.11, 0.095, 0.075 );

										} else {

											nodeVar497 = vec3<f32>( 0.13, 0.105, 0.085 );

										}

										nodeVar496 = nodeVar497;

									}

									nodeVar488 = nodeVar496;

								}

								nodeVar158 = nodeVar488;
								let nodeConst223 = min( nodeConst219, min( nodeConst221, nodeConst222 ) );
								let nodeConst224 = vec3<f32>( ( nodeConst198 + ( nodeConst220 * nodeConst223 ) ), ( nodeConst200 + ( nodeConst217.y * nodeConst223 ) ), ( nodeConst218 * nodeConst223 ) );
								let nodeConst232 = vec3<f32>( ( nodeConst197 * ( ( fn5( u32( ( nodeConst201 + 15.0 ) ) ) * 0.4 ) + 0.3 ) ), 2.3, ( nodeConst216 * 0.55 ) );
								let nodeConst233 = ( nodeConst224 - nodeConst232 );
								let nodeConst234 = dot( nodeConst233, nodeConst233 );
								nodeVar159 = ( 1.5 / ( ( ( ( nodeConst234 * nodeConst234 ) * 0.55 ) + nodeConst234 ) + 0.4 ) );
								let nodeConst235 = ( ( ( fn5( u32( ( nodeConst201 + 21.0 ) ) ) * 0.4 ) + 0.85 ) / nodeConst218 );
								let nodeConst236 = abs( ( ( nodeConst198 + ( nodeConst220 * nodeConst235 ) ) - ( nodeConst197 * ( ( fn5( u32( ( nodeConst201 + 22.0 ) ) ) * 0.45 ) + 0.2 ) ) ) );
								let nodeConst237 = ( nodeConst236 / 0.1 );
								let nodeConst238 = ( nodeConst200 + ( nodeConst217.y * nodeConst235 ) );
								let nodeConst239 = ( ( nodeConst238 - 1.58 ) / 0.135 );
								let nodeConst240 = ( ( max( step( ( ( nodeConst237 * nodeConst237 ) + ( nodeConst239 * nodeConst239 ) ), 1.0 ), step( nodeConst236, ( mix( 0.17, 0.23, smoothstep( 0.9, 1.3, nodeConst238 ) ) * smoothstep( 1.47, 1.36, nodeConst238 ) ) ) ) * step( nodeConst235, nodeConst223 ) ) * step( 0.25, fn5( u32( ( nodeConst201 + 23.0 ) ) ) ) );
								nodeVar158 = mix( nodeVar158, vec3<f32>( 0.07, 0.06, 0.06 ), nodeConst240 );
								nodeVar159 = mix( nodeVar159, 0.45, nodeConst240 );
								let nodeConst241 = ( 0.35 / nodeConst218 );
								let nodeConst242 = ( nodeConst200 + ( nodeConst217.y * nodeConst241 ) );
								let nodeConst243 = step( 0.8500000000000001, nodeConst242 );
								let nodeConst244 = ( ( step( nodeConst242, 0.92 ) * step( ( nodeConst198 + ( nodeConst220 * nodeConst241 ) ), ( nodeConst197 - 1.0 ) ) ) * step( nodeConst241, nodeConst223 ) );
								nodeVar158 = mix( nodeVar158, mix( vec3<f32>( 0.11, 0.06, 0.035 ), vec3<f32>( 0.3, 0.24, 0.17 ), nodeConst243 ), nodeConst244 );
								nodeVar159 = mix( nodeVar159, mix( 0.16, 1.0, nodeConst243 ), nodeConst244 );
								let nodeConst245 = ( nodeConst232.z / nodeConst218 );
								let nodeConst246 = ( ( nodeConst198 + ( nodeConst220 * nodeConst245 ) ) - nodeConst232.x );
								let nodeConst247 = ( ( nodeConst200 + ( nodeConst217.y * nodeConst245 ) ) - nodeConst232.y );
								let nodeConst248 = ( step( ( ( nodeConst246 * nodeConst246 ) + ( nodeConst247 * nodeConst247 ) ), 0.006 ) * step( nodeConst245, nodeConst223 ) );
								nodeVar119 = vec4<f32>( mix( nodeVar158, vec3<f32>( 1.0, 1.0, 1.0 ), nodeConst248 ), max( mix( nodeVar159, 4.0, nodeConst248 ), 0.02 ) );
								

							}

							

						}

						let nodeConst201 = ( ( ( nodeConst190 * 11.0 ) + ( floor( nodeConst196 ) * 3.0 ) ) + tsl_mod_float( nodeConst190, 7.0 ) );
						nodeVar460 = ( ( ( nodeVar119.xyz * vec3<f32>( nodeVar119.w ) ) * mix( mix( vec3<f32>( 1.0, 0.52, 0.2 ), vec3<f32>( 1.0, 0.68, 0.38 ), fn5( u32( ( nodeConst201 + 31.0 ) ) ) ), vec3<f32>( 0.62, 0.86, 1.0 ), step( 0.8, fn5( u32( ( nodeConst201 + 47.0 ) ) ) ) ) ) * vec3<f32>( 4.2 ) );

					} else {


						if ( ( nodeConst3 == 20.0 ) ) {

							let nodeConst79 = ( nodeVarying10 * vec4<f32>( 255.0 ) );
							let nodeConst190 = floor( ( nodeConst79.z / 4.0 ) );
							let nodeConst189 = floor( ( nodeConst79.w / 4.0 ) );
							let nodeConst249 = fn5( u32( ( ( nodeConst190 * 17.0 ) + nodeConst189 ) ) );
							let nodeConst250 = step( nodeConst249, 0.42 );

							if ( ( nodeConst250 > 0.5 ) ) {

								let nodeConst251 = fn5( u32( ( ( ( nodeConst190 * 3.0 ) + ( nodeConst189 * 7.0 ) ) + 40.0 ) ) );

								if ( ( nodeConst251 < 0.3 ) ) {

									nodeVar500 = vec3<f32>( 1.0, 0.36, 0.08 );

								} else {


									if ( ( nodeConst251 < 0.5 ) ) {

										nodeVar501 = vec3<f32>( 1.0, 0.1, 0.05 );

									} else {


										if ( ( nodeConst251 < 0.62 ) ) {

											nodeVar502 = vec3<f32>( 0.16, 0.8, 0.62 );

										} else {

											nodeVar502 = nodeUniform5.value[ i32( floor( ( nodeConst79.y + 0.5 ) ) ) ].xyz;

										}

										nodeVar501 = nodeVar502;

									}

									nodeVar500 = nodeVar501;

								}


								if ( nodeConst188 ) {

									let nodeConst191 = ( ( ( nodeConst79.z - ( nodeConst190 * 4.0 ) ) - 1.0 ) * 0.5 );
									let nodeConst192 = ( nodeConst189 > 31.5 );

									if ( nodeConst192 ) {

										nodeVar504 = 32.0;

									} else {

										nodeVar504 = 0.0;

									}

									let nodeConst193 = max( ( ( nodeConst189 - nodeVar504 ) / 6.0 ), 1.0 );
									let nodeConst194 = ( nodeConst193 * 3.4 );
									let nodeConst195 = max( floor( ( ( nodeConst194 / 2.7 ) + 0.5 ) ), 1.0 );
									let nodeConst196 = ( clamp( nodeConst191, 0.0, 0.9999 ) * nodeConst195 );
									let nodeConst201 = ( ( ( nodeConst190 * 11.0 ) + ( floor( nodeConst196 ) * 3.0 ) ) + tsl_mod_float( nodeConst190, 7.0 ) );
									let nodeConst197 = ( nodeConst194 / nodeConst195 );
									let nodeConst198 = ( fract( nodeConst196 ) * nodeConst197 );
									let nodeConst205 = ( ( ( nodeConst198 - ( nodeConst197 * 0.5 ) ) / 0.5 ) + 1.0 );
									let nodeConst206 = floor( ( fn5( u32( ( ( ( nodeConst201 * 5.0 ) + ( floor( nodeConst205 ) * 3.0 ) ) + 200.0 ) ) ) * 7.99 ) );
									let nodeConst199 = ( ( ( nodeConst79.w - ( nodeConst189 * 4.0 ) ) - 1.0 ) * 0.5 );
									let nodeConst200 = ( nodeConst199 * 3.4 );
									let nodeConst207 = ( ( ( nodeConst200 - 1.55 ) / 0.5 ) + 0.5 );
									nodeVar503 = vec2<f32>( ( ( tsl_mod_float( nodeConst206, 4.0 ) + fract( nodeConst205 ) ) / 4.0 ), ( 1.0 - ( ( ( floor( ( nodeConst206 / 4.0 ) ) + 8.0 ) + ( 1.0 - nodeConst207 ) ) / 10.0 ) ) );

								} else {

									let nodeConst192 = ( nodeConst189 > 31.5 );

									if ( nodeConst192 ) {

										nodeVar506 = 32.0;

									} else {

										nodeVar506 = 0.0;

									}

									let nodeConst193 = max( ( ( nodeConst189 - nodeVar506 ) / 6.0 ), 1.0 );

									if ( ( nodeConst193 < 1.45 ) ) {

										nodeVar505 = 1.0;

									} else {


										if ( ( nodeConst193 < 2.4 ) ) {

											nodeVar507 = 2.0;

										} else {

											nodeVar507 = 4.0;

										}

										nodeVar505 = nodeVar507;

									}


									if ( nodeConst192 ) {

										let nodeConst199 = ( ( ( nodeConst79.w - ( nodeConst189 * 4.0 ) ) - 1.0 ) * 0.5 );
										nodeVar508 = ( 1.0 - nodeConst199 );

									} else {

										let nodeConst191 = ( ( ( nodeConst79.z - ( nodeConst190 * 4.0 ) ) - 1.0 ) * 0.5 );
										nodeVar508 = nodeConst191;

									}

									let nodeConst208 = ( clamp( nodeVar508, 0.0, 0.999 ) * nodeVar505 );
									let nodeConst209 = floor( nodeConst208 );

									if ( nodeConst192 ) {

										let nodeConst191 = ( ( ( nodeConst79.z - ( nodeConst190 * 4.0 ) ) - 1.0 ) * 0.5 );
										let nodeConst210 = ( nodeConst193 / nodeVar505 );
										let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
										nodeVar509 = ( ( ( nodeConst191 - 0.5 ) / nodeConst211 ) + 0.5 );

									} else {

										let nodeConst210 = ( nodeConst193 / nodeVar505 );
										let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
										let nodeConst212 = ( ( ( ( fract( nodeConst208 ) - 0.5 ) * nodeConst210 ) / nodeConst211 ) + 0.5 );
										nodeVar509 = nodeConst212;

									}


									if ( nodeConst192 ) {

										let nodeConst210 = ( nodeConst193 / nodeVar505 );
										let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
										let nodeConst212 = ( ( ( ( fract( nodeConst208 ) - 0.5 ) * nodeConst210 ) / nodeConst211 ) + 0.5 );
										nodeVar510 = ( 1.0 - nodeConst212 );

									} else {

										let nodeConst199 = ( ( ( nodeConst79.w - ( nodeConst189 * 4.0 ) ) - 1.0 ) * 0.5 );
										let nodeConst210 = ( nodeConst193 / nodeVar505 );
										let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
										nodeVar510 = ( ( ( nodeConst199 - 0.5 ) / nodeConst211 ) + 0.5 );

									}

									nodeVar503 = vec2<f32>( ( ( ( ( 4.0 - nodeVar505 ) + nodeConst209 ) + nodeVar509 ) / 4.0 ), ( 1.0 - ( ( tsl_mod_float( nodeConst190, 8.0 ) + ( 1.0 - nodeVar510 ) ) / 10.0 ) ) );

								}

								nodeVar133 = textureSample( nodeUniform6, nodeUniform6_sampler, nodeVar503 );

								if ( nodeConst188 ) {

									let nodeConst191 = ( ( ( nodeConst79.z - ( nodeConst190 * 4.0 ) ) - 1.0 ) * 0.5 );
									let nodeConst192 = ( nodeConst189 > 31.5 );

									if ( nodeConst192 ) {

										nodeVar512 = 32.0;

									} else {

										nodeVar512 = 0.0;

									}

									let nodeConst193 = max( ( ( nodeConst189 - nodeVar512 ) / 6.0 ), 1.0 );
									let nodeConst194 = ( nodeConst193 * 3.4 );
									let nodeConst195 = max( floor( ( ( nodeConst194 / 2.7 ) + 0.5 ) ), 1.0 );
									let nodeConst196 = ( clamp( nodeConst191, 0.0, 0.9999 ) * nodeConst195 );
									let nodeConst197 = ( nodeConst194 / nodeConst195 );
									let nodeConst198 = ( fract( nodeConst196 ) * nodeConst197 );
									let nodeConst205 = ( ( ( nodeConst198 - ( nodeConst197 * 0.5 ) ) / 0.5 ) + 1.0 );
									let nodeConst199 = ( ( ( nodeConst79.w - ( nodeConst189 * 4.0 ) ) - 1.0 ) * 0.5 );
									let nodeConst200 = ( nodeConst199 * 3.4 );
									let nodeConst207 = ( ( ( nodeConst200 - 1.55 ) / 0.5 ) + 0.5 );
									nodeVar511 = ( ( ( ( step( 0.0, nodeConst205 ) * step( nodeConst205, 1.999 ) ) * step( abs( ( fract( nodeConst205 ) - 0.5 ) ), 0.44 ) ) * step( 0.0, nodeConst207 ) ) * step( nodeConst207, 1.0 ) );

								} else {

									let nodeConst192 = ( nodeConst189 > 31.5 );

									if ( nodeConst192 ) {

										let nodeConst191 = ( ( ( nodeConst79.z - ( nodeConst190 * 4.0 ) ) - 1.0 ) * 0.5 );

										if ( nodeConst192 ) {

											nodeVar514 = 32.0;

										} else {

											nodeVar514 = 0.0;

										}

										let nodeConst193 = max( ( ( nodeConst189 - nodeVar514 ) / 6.0 ), 1.0 );

										if ( ( nodeConst193 < 1.45 ) ) {

											nodeVar515 = 1.0;

										} else {


											if ( ( nodeConst193 < 2.4 ) ) {

												nodeVar516 = 2.0;

											} else {

												nodeVar516 = 4.0;

											}

											nodeVar515 = nodeVar516;

										}

										let nodeConst210 = ( nodeConst193 / nodeVar515 );
										let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
										nodeVar513 = ( ( ( nodeConst191 - 0.5 ) / nodeConst211 ) + 0.5 );

									} else {


										if ( nodeConst192 ) {

											let nodeConst199 = ( ( ( nodeConst79.w - ( nodeConst189 * 4.0 ) ) - 1.0 ) * 0.5 );
											nodeVar517 = ( 1.0 - nodeConst199 );

										} else {

											let nodeConst191 = ( ( ( nodeConst79.z - ( nodeConst190 * 4.0 ) ) - 1.0 ) * 0.5 );
											nodeVar517 = nodeConst191;

										}


										if ( nodeConst192 ) {

											nodeVar519 = 32.0;

										} else {

											nodeVar519 = 0.0;

										}

										let nodeConst193 = max( ( ( nodeConst189 - nodeVar519 ) / 6.0 ), 1.0 );

										if ( ( nodeConst193 < 1.45 ) ) {

											nodeVar518 = 1.0;

										} else {


											if ( ( nodeConst193 < 2.4 ) ) {

												nodeVar520 = 2.0;

											} else {

												nodeVar520 = 4.0;

											}

											nodeVar518 = nodeVar520;

										}

										let nodeConst208 = ( clamp( nodeVar517, 0.0, 0.999 ) * nodeVar518 );
										let nodeConst210 = ( nodeConst193 / nodeVar518 );
										let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
										let nodeConst212 = ( ( ( ( fract( nodeConst208 ) - 0.5 ) * nodeConst210 ) / nodeConst211 ) + 0.5 );
										nodeVar513 = nodeConst212;

									}


									if ( nodeConst192 ) {


										if ( nodeConst192 ) {

											let nodeConst199 = ( ( ( nodeConst79.w - ( nodeConst189 * 4.0 ) ) - 1.0 ) * 0.5 );
											nodeVar522 = ( 1.0 - nodeConst199 );

										} else {

											let nodeConst191 = ( ( ( nodeConst79.z - ( nodeConst190 * 4.0 ) ) - 1.0 ) * 0.5 );
											nodeVar522 = nodeConst191;

										}


										if ( nodeConst192 ) {

											nodeVar524 = 32.0;

										} else {

											nodeVar524 = 0.0;

										}

										let nodeConst193 = max( ( ( nodeConst189 - nodeVar524 ) / 6.0 ), 1.0 );

										if ( ( nodeConst193 < 1.45 ) ) {

											nodeVar523 = 1.0;

										} else {


											if ( ( nodeConst193 < 2.4 ) ) {

												nodeVar525 = 2.0;

											} else {

												nodeVar525 = 4.0;

											}

											nodeVar523 = nodeVar525;

										}

										let nodeConst208 = ( clamp( nodeVar522, 0.0, 0.999 ) * nodeVar523 );
										let nodeConst210 = ( nodeConst193 / nodeVar523 );
										let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
										let nodeConst212 = ( ( ( ( fract( nodeConst208 ) - 0.5 ) * nodeConst210 ) / nodeConst211 ) + 0.5 );
										nodeVar521 = ( 1.0 - nodeConst212 );

									} else {

										let nodeConst199 = ( ( ( nodeConst79.w - ( nodeConst189 * 4.0 ) ) - 1.0 ) * 0.5 );

										if ( nodeConst192 ) {

											nodeVar526 = 32.0;

										} else {

											nodeVar526 = 0.0;

										}

										let nodeConst193 = max( ( ( nodeConst189 - nodeVar526 ) / 6.0 ), 1.0 );

										if ( ( nodeConst193 < 1.45 ) ) {

											nodeVar527 = 1.0;

										} else {


											if ( ( nodeConst193 < 2.4 ) ) {

												nodeVar528 = 2.0;

											} else {

												nodeVar528 = 4.0;

											}

											nodeVar527 = nodeVar528;

										}

										let nodeConst210 = ( nodeConst193 / nodeVar527 );
										let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
										nodeVar521 = ( ( ( nodeConst199 - 0.5 ) / nodeConst211 ) + 0.5 );

									}

									nodeVar511 = ( ( ( ( step( 0.0, nodeVar513 ) * step( nodeVar513, 1.0 ) ) * step( 0.0, nodeVar521 ) ) * step( nodeVar521, 1.0 ) ) * step( 0.5, nodeConst189 ) );

								}

								let nodeConst213 = ( nodeVar133.x * nodeVar511 );
								let nodeConst192 = ( nodeConst189 > 31.5 );

								if ( nodeConst192 ) {

									let nodeConst199 = ( ( ( nodeConst79.w - ( nodeConst189 * 4.0 ) ) - 1.0 ) * 0.5 );
									nodeVar529 = ( 1.0 - nodeConst199 );

								} else {

									let nodeConst191 = ( ( ( nodeConst79.z - ( nodeConst190 * 4.0 ) ) - 1.0 ) * 0.5 );
									nodeVar529 = nodeConst191;

								}


								if ( nodeConst192 ) {

									nodeVar531 = 32.0;

								} else {

									nodeVar531 = 0.0;

								}

								let nodeConst193 = max( ( ( nodeConst189 - nodeVar531 ) / 6.0 ), 1.0 );

								if ( ( nodeConst193 < 1.45 ) ) {

									nodeVar530 = 1.0;

								} else {


									if ( ( nodeConst193 < 2.4 ) ) {

										nodeVar532 = 2.0;

									} else {

										nodeVar532 = 4.0;

									}

									nodeVar530 = nodeVar532;

								}

								let nodeConst208 = ( clamp( nodeVar529, 0.0, 0.999 ) * nodeVar530 );
								let nodeConst209 = floor( nodeConst208 );
								nodeVar499 = ( ( ( nodeVar500 * vec3<f32>( nodeConst213 ) ) * vec3<f32>( ( 1.0 - ( step( 0.8, fn5( u32( ( ( ( nodeConst190 * 5.0 ) + nodeConst209 ) + 90.0 ) ) ) ) * 0.95 ) ) ) ) * vec3<f32>( 4.2 ) );

							} else {


								if ( nodeConst188 ) {

									let nodeConst191 = ( ( ( nodeConst79.z - ( nodeConst190 * 4.0 ) ) - 1.0 ) * 0.5 );
									let nodeConst192 = ( nodeConst189 > 31.5 );

									if ( nodeConst192 ) {

										nodeVar534 = 32.0;

									} else {

										nodeVar534 = 0.0;

									}

									let nodeConst193 = max( ( ( nodeConst189 - nodeVar534 ) / 6.0 ), 1.0 );
									let nodeConst194 = ( nodeConst193 * 3.4 );
									let nodeConst195 = max( floor( ( ( nodeConst194 / 2.7 ) + 0.5 ) ), 1.0 );
									let nodeConst196 = ( clamp( nodeConst191, 0.0, 0.9999 ) * nodeConst195 );
									let nodeConst201 = ( ( ( nodeConst190 * 11.0 ) + ( floor( nodeConst196 ) * 3.0 ) ) + tsl_mod_float( nodeConst190, 7.0 ) );
									let nodeConst197 = ( nodeConst194 / nodeConst195 );
									let nodeConst198 = ( fract( nodeConst196 ) * nodeConst197 );
									let nodeConst205 = ( ( ( nodeConst198 - ( nodeConst197 * 0.5 ) ) / 0.5 ) + 1.0 );
									let nodeConst206 = floor( ( fn5( u32( ( ( ( nodeConst201 * 5.0 ) + ( floor( nodeConst205 ) * 3.0 ) ) + 200.0 ) ) ) * 7.99 ) );
									let nodeConst199 = ( ( ( nodeConst79.w - ( nodeConst189 * 4.0 ) ) - 1.0 ) * 0.5 );
									let nodeConst200 = ( nodeConst199 * 3.4 );
									let nodeConst207 = ( ( ( nodeConst200 - 1.55 ) / 0.5 ) + 0.5 );
									nodeVar533 = vec2<f32>( ( ( tsl_mod_float( nodeConst206, 4.0 ) + fract( nodeConst205 ) ) / 4.0 ), ( 1.0 - ( ( ( floor( ( nodeConst206 / 4.0 ) ) + 8.0 ) + ( 1.0 - nodeConst207 ) ) / 10.0 ) ) );

								} else {

									let nodeConst192 = ( nodeConst189 > 31.5 );

									if ( nodeConst192 ) {

										nodeVar536 = 32.0;

									} else {

										nodeVar536 = 0.0;

									}

									let nodeConst193 = max( ( ( nodeConst189 - nodeVar536 ) / 6.0 ), 1.0 );

									if ( ( nodeConst193 < 1.45 ) ) {

										nodeVar535 = 1.0;

									} else {


										if ( ( nodeConst193 < 2.4 ) ) {

											nodeVar537 = 2.0;

										} else {

											nodeVar537 = 4.0;

										}

										nodeVar535 = nodeVar537;

									}


									if ( nodeConst192 ) {

										let nodeConst199 = ( ( ( nodeConst79.w - ( nodeConst189 * 4.0 ) ) - 1.0 ) * 0.5 );
										nodeVar538 = ( 1.0 - nodeConst199 );

									} else {

										let nodeConst191 = ( ( ( nodeConst79.z - ( nodeConst190 * 4.0 ) ) - 1.0 ) * 0.5 );
										nodeVar538 = nodeConst191;

									}

									let nodeConst208 = ( clamp( nodeVar538, 0.0, 0.999 ) * nodeVar535 );
									let nodeConst209 = floor( nodeConst208 );

									if ( nodeConst192 ) {

										let nodeConst191 = ( ( ( nodeConst79.z - ( nodeConst190 * 4.0 ) ) - 1.0 ) * 0.5 );
										let nodeConst210 = ( nodeConst193 / nodeVar535 );
										let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
										nodeVar539 = ( ( ( nodeConst191 - 0.5 ) / nodeConst211 ) + 0.5 );

									} else {

										let nodeConst210 = ( nodeConst193 / nodeVar535 );
										let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
										let nodeConst212 = ( ( ( ( fract( nodeConst208 ) - 0.5 ) * nodeConst210 ) / nodeConst211 ) + 0.5 );
										nodeVar539 = nodeConst212;

									}


									if ( nodeConst192 ) {

										let nodeConst210 = ( nodeConst193 / nodeVar535 );
										let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
										let nodeConst212 = ( ( ( ( fract( nodeConst208 ) - 0.5 ) * nodeConst210 ) / nodeConst211 ) + 0.5 );
										nodeVar540 = ( 1.0 - nodeConst212 );

									} else {

										let nodeConst199 = ( ( ( nodeConst79.w - ( nodeConst189 * 4.0 ) ) - 1.0 ) * 0.5 );
										let nodeConst210 = ( nodeConst193 / nodeVar535 );
										let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
										nodeVar540 = ( ( ( nodeConst199 - 0.5 ) / nodeConst211 ) + 0.5 );

									}

									nodeVar533 = vec2<f32>( ( ( ( ( 4.0 - nodeVar535 ) + nodeConst209 ) + nodeVar539 ) / 4.0 ), ( 1.0 - ( ( tsl_mod_float( nodeConst190, 8.0 ) + ( 1.0 - nodeVar540 ) ) / 10.0 ) ) );

								}

								nodeVar133 = textureSample( nodeUniform6, nodeUniform6_sampler, nodeVar533 );

								if ( nodeConst188 ) {

									let nodeConst191 = ( ( ( nodeConst79.z - ( nodeConst190 * 4.0 ) ) - 1.0 ) * 0.5 );
									let nodeConst192 = ( nodeConst189 > 31.5 );

									if ( nodeConst192 ) {

										nodeVar542 = 32.0;

									} else {

										nodeVar542 = 0.0;

									}

									let nodeConst193 = max( ( ( nodeConst189 - nodeVar542 ) / 6.0 ), 1.0 );
									let nodeConst194 = ( nodeConst193 * 3.4 );
									let nodeConst195 = max( floor( ( ( nodeConst194 / 2.7 ) + 0.5 ) ), 1.0 );
									let nodeConst196 = ( clamp( nodeConst191, 0.0, 0.9999 ) * nodeConst195 );
									let nodeConst197 = ( nodeConst194 / nodeConst195 );
									let nodeConst198 = ( fract( nodeConst196 ) * nodeConst197 );
									let nodeConst205 = ( ( ( nodeConst198 - ( nodeConst197 * 0.5 ) ) / 0.5 ) + 1.0 );
									let nodeConst199 = ( ( ( nodeConst79.w - ( nodeConst189 * 4.0 ) ) - 1.0 ) * 0.5 );
									let nodeConst200 = ( nodeConst199 * 3.4 );
									let nodeConst207 = ( ( ( nodeConst200 - 1.55 ) / 0.5 ) + 0.5 );
									nodeVar541 = ( ( ( ( step( 0.0, nodeConst205 ) * step( nodeConst205, 1.999 ) ) * step( abs( ( fract( nodeConst205 ) - 0.5 ) ), 0.44 ) ) * step( 0.0, nodeConst207 ) ) * step( nodeConst207, 1.0 ) );

								} else {

									let nodeConst192 = ( nodeConst189 > 31.5 );

									if ( nodeConst192 ) {

										let nodeConst191 = ( ( ( nodeConst79.z - ( nodeConst190 * 4.0 ) ) - 1.0 ) * 0.5 );

										if ( nodeConst192 ) {

											nodeVar544 = 32.0;

										} else {

											nodeVar544 = 0.0;

										}

										let nodeConst193 = max( ( ( nodeConst189 - nodeVar544 ) / 6.0 ), 1.0 );

										if ( ( nodeConst193 < 1.45 ) ) {

											nodeVar545 = 1.0;

										} else {


											if ( ( nodeConst193 < 2.4 ) ) {

												nodeVar546 = 2.0;

											} else {

												nodeVar546 = 4.0;

											}

											nodeVar545 = nodeVar546;

										}

										let nodeConst210 = ( nodeConst193 / nodeVar545 );
										let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
										nodeVar543 = ( ( ( nodeConst191 - 0.5 ) / nodeConst211 ) + 0.5 );

									} else {


										if ( nodeConst192 ) {

											let nodeConst199 = ( ( ( nodeConst79.w - ( nodeConst189 * 4.0 ) ) - 1.0 ) * 0.5 );
											nodeVar547 = ( 1.0 - nodeConst199 );

										} else {

											let nodeConst191 = ( ( ( nodeConst79.z - ( nodeConst190 * 4.0 ) ) - 1.0 ) * 0.5 );
											nodeVar547 = nodeConst191;

										}


										if ( nodeConst192 ) {

											nodeVar549 = 32.0;

										} else {

											nodeVar549 = 0.0;

										}

										let nodeConst193 = max( ( ( nodeConst189 - nodeVar549 ) / 6.0 ), 1.0 );

										if ( ( nodeConst193 < 1.45 ) ) {

											nodeVar548 = 1.0;

										} else {


											if ( ( nodeConst193 < 2.4 ) ) {

												nodeVar550 = 2.0;

											} else {

												nodeVar550 = 4.0;

											}

											nodeVar548 = nodeVar550;

										}

										let nodeConst208 = ( clamp( nodeVar547, 0.0, 0.999 ) * nodeVar548 );
										let nodeConst210 = ( nodeConst193 / nodeVar548 );
										let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
										let nodeConst212 = ( ( ( ( fract( nodeConst208 ) - 0.5 ) * nodeConst210 ) / nodeConst211 ) + 0.5 );
										nodeVar543 = nodeConst212;

									}


									if ( nodeConst192 ) {


										if ( nodeConst192 ) {

											let nodeConst199 = ( ( ( nodeConst79.w - ( nodeConst189 * 4.0 ) ) - 1.0 ) * 0.5 );
											nodeVar552 = ( 1.0 - nodeConst199 );

										} else {

											let nodeConst191 = ( ( ( nodeConst79.z - ( nodeConst190 * 4.0 ) ) - 1.0 ) * 0.5 );
											nodeVar552 = nodeConst191;

										}


										if ( nodeConst192 ) {

											nodeVar554 = 32.0;

										} else {

											nodeVar554 = 0.0;

										}

										let nodeConst193 = max( ( ( nodeConst189 - nodeVar554 ) / 6.0 ), 1.0 );

										if ( ( nodeConst193 < 1.45 ) ) {

											nodeVar553 = 1.0;

										} else {


											if ( ( nodeConst193 < 2.4 ) ) {

												nodeVar555 = 2.0;

											} else {

												nodeVar555 = 4.0;

											}

											nodeVar553 = nodeVar555;

										}

										let nodeConst208 = ( clamp( nodeVar552, 0.0, 0.999 ) * nodeVar553 );
										let nodeConst210 = ( nodeConst193 / nodeVar553 );
										let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
										let nodeConst212 = ( ( ( ( fract( nodeConst208 ) - 0.5 ) * nodeConst210 ) / nodeConst211 ) + 0.5 );
										nodeVar551 = ( 1.0 - nodeConst212 );

									} else {

										let nodeConst199 = ( ( ( nodeConst79.w - ( nodeConst189 * 4.0 ) ) - 1.0 ) * 0.5 );

										if ( nodeConst192 ) {

											nodeVar556 = 32.0;

										} else {

											nodeVar556 = 0.0;

										}

										let nodeConst193 = max( ( ( nodeConst189 - nodeVar556 ) / 6.0 ), 1.0 );

										if ( ( nodeConst193 < 1.45 ) ) {

											nodeVar557 = 1.0;

										} else {


											if ( ( nodeConst193 < 2.4 ) ) {

												nodeVar558 = 2.0;

											} else {

												nodeVar558 = 4.0;

											}

											nodeVar557 = nodeVar558;

										}

										let nodeConst210 = ( nodeConst193 / nodeVar557 );
										let nodeConst211 = ( min( nodeConst210, 1.0 ) * 0.84 );
										nodeVar551 = ( ( ( nodeConst199 - 0.5 ) / nodeConst211 ) + 0.5 );

									}

									nodeVar541 = ( ( ( ( step( 0.0, nodeVar543 ) * step( nodeVar543, 1.0 ) ) * step( 0.0, nodeVar551 ) ) * step( nodeVar551, 1.0 ) ) * step( 0.5, nodeConst189 ) );

								}

								let nodeConst213 = ( nodeVar133.x * nodeVar541 );
								let nodeConst252 = step( 0.8, nodeConst249 );

								if ( nodeConst6 ) {

									nodeVar559 = v_positionWorld.xz;

								} else {


									if ( ( nodeConst5.x > nodeConst5.z ) ) {

										nodeVar560 = v_positionWorld.z;

									} else {

										nodeVar560 = v_positionWorld.x;

									}

									nodeVar559 = vec2<f32>( nodeVar560, v_positionWorld.y );

								}

								let nodeConst7 = vec2<f32>( ( ( nodeVar559.x * 0.81 ) - ( nodeVar559.y * 0.59 ) ), ( ( nodeVar559.x * 0.59 ) + ( nodeVar559.y * 0.81 ) ) );
								nodeVar3 = textureSample( nodeUniform0, nodeUniform0_sampler, ( nodeConst7 * vec2<f32>( 0.021 ) ) );
								nodeVar4 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 0.13 ) ) + vec2<f32>( 0.31, 0.17 ) ) );
								nodeVar8 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 0.37 ) ) + vec2<f32>( 0.53, 0.29 ) ) );
								let nodeConst9 = smoothstep( 45.0, 6.0, length( ( v_positionWorld - render.cameraPosition ) ) );
								nodeVar9 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 1.9 ) ) + vec2<f32>( 0.17, 0.71 ) ) );
								let nodeConst10 = smoothstep( 18.0, 4.0, length( ( v_positionWorld - render.cameraPosition ) ) );
								let nodeConst11 = smoothstep( 0.4, 0.68, ( ( ( nodeVar3.x * 0.6 ) + ( nodeVar4.x * 0.4 ) ) + ( ( ( ( nodeVar8.y - 0.5 ) * nodeConst9 ) + ( ( nodeVar9.x - 0.5 ) * nodeConst10 ) ) * 0.2 ) ) );
								let nodeConst191 = ( ( ( nodeConst79.z - ( nodeConst190 * 4.0 ) ) - 1.0 ) * 0.5 );
								let nodeConst199 = ( ( ( nodeConst79.w - ( nodeConst189 * 4.0 ) ) - 1.0 ) * 0.5 );
								let nodeConst253 = ( min( max( ( ( max( abs( ( nodeConst191 - 0.5 ) ), abs( ( nodeConst199 - 0.5 ) ) ) - 0.46 ) * 25.0 ), 0.0 ), 1.0 ) * step( 0.5, nodeConst189 ) );
								nodeVar499 = ( ( ( ( mix( vec3<f32>( 1.0, 0.7, 0.36 ), vec3<f32>( 0.16, 0.015, 0.01 ), nodeConst213 ) * vec3<f32>( nodeConst252 ) ) * vec3<f32>( 0.55 ) ) * vec3<f32>( ( 1.0 - ( nodeConst11 * 0.5 ) ) ) ) * vec3<f32>( ( 1.0 - nodeConst253 ) ) );

							}

							nodeVar498 = nodeVar499;

						} else {


							if ( ( nodeConst3 == 29.0 ) ) {

								let nodeConst79 = ( nodeVarying10 * vec4<f32>( 255.0 ) );

								if ( nodeConst6 ) {

									nodeVar562 = 0.12;

								} else {

									nodeVar562 = 2.6;

								}

								nodeVar561 = ( mix( nodeUniform5.value[ i32( floor( ( nodeConst79.y + 0.5 ) ) ) ].xyz, vec3<f32>( 1.0, 0.62, 0.3 ), 0.4 ) * vec3<f32>( nodeVar562 ) );

							} else {


								if ( ( nodeConst3 == 30.0 ) ) {

									let nodeConst79 = ( nodeVarying10 * vec4<f32>( 255.0 ) );
									nodeVar563 = ( nodeUniform5.value[ i32( floor( ( nodeConst79.y + 0.5 ) ) ) ].xyz * vec3<f32>( 0.07 ) );

								} else {

									nodeVar563 = vec3<f32>( 0.0, 0.0, 0.0 );

								}

								nodeVar561 = nodeVar563;

							}

							nodeVar498 = nodeVar561;

						}

						nodeVar460 = nodeVar498;

					}

					nodeVar455 = nodeVar460;

				}

				nodeVar454 = nodeVar455;

			}

			nodeVar426 = nodeVar454;

		}

		nodeVar425 = nodeVar426;

	}

	normalWorldGeometry = normalize( v_normalWorldGeometry );
	let nodeConst5 = abs( normalWorldGeometry );

	if ( ( nodeConst5.x > nodeConst5.z ) ) {

		nodeVar564 = v_positionWorld.z;

	} else {

		nodeVar564 = v_positionWorld.x;

	}

	let nodeConst16 = vec2<f32>( ( nodeVar564 / 2.7 ), ( v_positionWorld.y / 3.1 ) );
	let nodeConst20 = floor( nodeConst16 );
	let nodeConst27 = fn5( u32( ( ( nodeConst20.x + 8000.0 ) + ( nodeConst20.y * 71.0 ) ) ) );
	let nodeConst305 = fract( ( nodeConst27 * 91.0 ) );
	let nodeConst17 = fract( nodeConst16 );
	let nodeConst18 = ( fract( ( nodeConst16.x / 5.0 ) ) * 5.0 );
	let nodeConst19 = floor( nodeConst18 );
	let nodeConst21 = floor( ( nodeConst20.y / 3.0 ) );
	let nodeConst22 = fn5( u32( ( ( floor( ( nodeConst20.x / 5.0 ) ) + 1300.0 ) + ( nodeConst21 * 53.0 ) ) ) );
	let nodeConst23 = ( step( 0.55, fract( ( nodeConst22 * 61.0 ) ) ) + 3.0 );
	let nodeConst24 = floor( ( fract( ( nodeConst22 * 13.0 ) ) * ( 6.0 - nodeConst23 ) ) );
	let nodeConst25 = ( nodeConst24 + ( nodeConst23 * 0.5 ) );
	let nodeConst26 = ( ( nodeConst19 + 0.5 ) - nodeConst25 );
	let nodeConst28 = ( ( 1.35 - ( nodeConst26 * 0.25 ) ) + ( ( fract( ( nodeConst27 * 211.0 ) ) - 0.5 ) * 0.2 ) );
	nodeVar12 = ( ( nodeConst17.x * 2.7 ) - nodeConst28 );
	let nodeConst29 = fract( ( nodeConst27 * 67.0 ) );

	if ( ( nodeConst29 < 0.1 ) ) {

		nodeVar565 = 0.4;

	} else {


		if ( ( nodeConst29 < 0.4 ) ) {

			nodeVar566 = 0.33;

		} else {


			if ( ( nodeConst29 < 0.8 ) ) {

				nodeVar567 = 0.46;

			} else {

				nodeVar567 = 0.6;

			}

			nodeVar566 = nodeVar567;

		}

		nodeVar565 = nodeVar566;

	}

	nodeVar16 = nodeVar565;
	let nodeConst51 = ( nodeVar12 / nodeVar16 );
	let nodeConst45 = normalize( ( v_positionWorld - render.cameraPosition ) );
	let nodeConst52 = step( abs( normalWorldGeometry.z ), abs( normalWorldGeometry.x ) );
	let nodeConst46 = max( abs( dot( nodeConst45, normalWorldGeometry ) ), 0.12 );
	let nodeConst47 = ( ( 0.4 / nodeConst46 ) * 0.0 );
	let nodeConst53 = ( ( ( mix( nodeConst45.x, nodeConst45.z, nodeConst52 ) + ( mix( normalWorldGeometry.x, normalWorldGeometry.z, nodeConst52 ) * nodeConst46 ) ) * nodeConst47 ) / nodeVar16 );
	let nodeConst54 = ( nodeConst51 + nodeConst53 );
	nodeVar21 = step( nodeConst29, 0.1 );
	let nodeConst36 = ( max( fwidth( nodeConst16.x ), 0.004 ) * 2.7 );

	if ( ( nodeConst29 < 0.1 ) ) {

		nodeVar568 = 0.925;

	} else {


		if ( ( nodeConst29 < 0.4 ) ) {

			nodeVar569 = 0.43;

		} else {


			if ( ( nodeConst29 < 0.8 ) ) {

				nodeVar570 = 0.59;

			} else {

				nodeVar570 = 0.5;

			}

			nodeVar569 = nodeVar570;

		}

		nodeVar568 = nodeVar569;

	}

	nodeVar20 = nodeVar568;
	let nodeConst37 = ( max( fwidth( nodeConst16.y ), 0.004 ) * 3.1 );
	let nodeConst30 = ( ( fract( ( nodeConst22 * 41.0 ) ) - 0.5 ) * 0.7 );
	let nodeConst31 = ( ( nodeConst30 * nodeConst26 ) + 1.5 );
	nodeVar22 = ( ( nodeConst17.y * 3.1 ) - mix( ( ( ( nodeConst31 + ( ( fract( ( nodeConst27 * 157.0 ) ) - 0.5 ) * 0.3 ) ) - 0.59 ) + nodeVar20 ), min( ( nodeConst31 + 0.125 ), 2.0 ), nodeVar21 ) );
	let nodeConst32 = floor( ( fract( ( nodeConst16.y / 3.0 ) ) * 3.0 ) );
	let nodeConst33 = floor( ( fract( ( nodeConst22 * 29.0 ) ) * 2.0 ) );
	let nodeConst34 = ( nodeConst21 * 9.3 );
	let nodeConst35 = step( ( ( ( smoothstep( 348.0, 358.0, nodeConst34 ) * -0.32 ) + ( smoothstep( 424.0, 434.0, nodeConst34 ) * 0.28 ) ) + 0.76 ), fn5( u32( ( ( floor( ( nodeConst20.x / 5.0 ) ) + 900.0 ) + ( nodeConst21 * 47.0 ) ) ) ) );

	if ( ( nodeConst3 == 4.0 ) ) {

		nodeVar571 = step( abs( normalWorldGeometry.y ), 0.45 );

	} else {

		nodeVar571 = 0.0;

	}

	nodeVar24 = ( ( ( ( ( ( step( nodeConst24, nodeConst19 ) * step( nodeConst19, ( ( nodeConst24 + nodeConst23 ) - 0.5 ) ) ) * step( abs( ( nodeConst32 - nodeConst33 ) ), 0.5 ) ) + ( ( step( ( nodeConst24 + 0.5 ), nodeConst19 ) * step( nodeConst19, ( ( nodeConst24 + floor( ( fract( ( nodeConst22 * 7.0 ) ) * 3.0 ) ) ) + 0.5 ) ) ) * step( abs( ( ( nodeConst32 - nodeConst33 ) - 1.0 ) ), 0.5 ) ) ) * step( 0.08, nodeConst27 ) ) * nodeConst35 ) * nodeVar571 );
	let nodeConst38 = ( ( ( 1.0 - smoothstep( ( nodeVar16 - nodeConst36 ), ( nodeVar16 + nodeConst36 ), abs( nodeVar12 ) ) ) * ( 1.0 - smoothstep( ( nodeVar20 - nodeConst37 ), ( nodeVar20 + nodeConst37 ), abs( nodeVar22 ) ) ) ) * nodeVar24 );
	let nodeConst43 = max( 0.035, nodeConst37 );
	let nodeConst44 = ( nodeVar22 / nodeVar20 );
	let nodeConst48 = ( ( ( nodeConst45.y + ( normalWorldGeometry.y * nodeConst46 ) ) * nodeConst47 ) / nodeVar20 );
	let nodeConst49 = ( nodeConst44 + nodeConst48 );
	let nodeConst50 = max( 0.035, nodeConst36 );
	let nodeConst55 = ( max( ( max( ( 1.0 - smoothstep( nodeConst43, ( nodeConst43 * 1.6 ), abs( ( ( nodeConst49 - 0.38 ) * nodeVar20 ) ) ) ), ( ( 1.0 - smoothstep( nodeConst50, ( nodeConst50 * 1.6 ), abs( ( nodeConst54 * nodeVar16 ) ) ) ) * step( 0.8, nodeConst29 ) ) ) * ( 0.035 / max( nodeConst50, nodeConst43 ) ) ), ( step( min( ( nodeVar16 * ( 1.0 - abs( nodeConst54 ) ) ), ( nodeVar20 * ( 1.0 - abs( nodeConst49 ) ) ) ), 0.05 ) * 0.0 ) ) * ( 1.0 - nodeVar21 ) );
	let nodeConst57 = ( ( step( abs( nodeConst54 ), 0.5 ) * step( 0.3, nodeConst49 ) ) * step( nodeConst49, 0.78 ) );
	let nodeConst58 = ( ( 1.0 - ( nodeConst51 * sign( nodeConst53 ) ) ) / max( abs( nodeConst53 ), 0.0001 ) );
	let nodeConst59 = ( ( 1.0 - ( nodeConst44 * sign( nodeConst48 ) ) ) / max( abs( nodeConst48 ), 0.0001 ) );
	let nodeConst60 = clamp( min( nodeConst58, nodeConst59 ), 0.0, 1.0 );
	let nodeConst61 = ( step( min( nodeConst58, nodeConst59 ), 1.0 ) * step( 0.001, 0.0 ) );
	let nodeConst306 = max( max( nodeConst36, nodeConst37 ), 0.05 );

	if ( ( nodeConst28 < 1.35 ) ) {

		nodeVar572 = 0.7;

	} else {

		nodeVar572 = -0.7;

	}

	let nodeConst307 = length( vec2<f32>( ( nodeVar12 - nodeVar572 ), ( nodeVar22 - 0.75 ) ) );
	let nodeConst6 = ( nodeConst5.y > 0.6 );

	if ( nodeConst6 ) {

		nodeVar573 = v_positionWorld.xz;

	} else {

		nodeVar573 = vec2<f32>( nodeVar564, v_positionWorld.y );

	}

	let nodeConst7 = vec2<f32>( ( ( nodeVar573.x * 0.81 ) - ( nodeVar573.y * 0.59 ) ), ( ( nodeVar573.x * 0.59 ) + ( nodeVar573.y * 0.81 ) ) );
	nodeVar3 = textureSample( nodeUniform0, nodeUniform0_sampler, ( nodeConst7 * vec2<f32>( 0.021 ) ) );
	nodeVar4 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 0.13 ) ) + vec2<f32>( 0.31, 0.17 ) ) );
	nodeVar6 = textureSample( nodeUniform0, nodeUniform0_sampler, vec2<f32>( ( ( nodeVar564 * 0.053 ) + ( nodeVar4.y * 0.012 ) ), ( v_positionWorld.y * 0.011 ) ) );

	if ( nodeConst6 ) {

		nodeVar574 = 0.0;

	} else {

		nodeVar574 = 1.0;

	}

	let nodeConst8 = ( ( smoothstep( 0.5, 0.85, nodeVar6.z ) * smoothstep( 0.42, 0.62, mix( nodeVar3.y, nodeVar4.x, 0.45 ) ) ) * nodeVar574 );
	nodeVar8 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 0.37 ) ) + vec2<f32>( 0.53, 0.29 ) ) );
	let nodeConst9 = smoothstep( 45.0, 6.0, length( ( v_positionWorld - render.cameraPosition ) ) );
	nodeVar9 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 1.9 ) ) + vec2<f32>( 0.17, 0.71 ) ) );
	let nodeConst10 = smoothstep( 18.0, 4.0, length( ( v_positionWorld - render.cameraPosition ) ) );
	let nodeConst11 = smoothstep( 0.4, 0.68, ( ( ( nodeVar3.x * 0.6 ) + ( nodeVar4.x * 0.4 ) ) + ( ( ( ( nodeVar8.y - 0.5 ) * nodeConst9 ) + ( ( nodeVar9.x - 0.5 ) * nodeConst10 ) ) * 0.2 ) ) );
	let nodeConst12 = fract( ( ( ( nodeVar3.x * 1.9 ) + ( v_positionWorld.y * 0.083 ) ) + ( nodeVar4.y * 0.25 ) ) );
	nodeVar10 = textureSample( nodeUniform0, nodeUniform0_sampler, vec2<f32>( ( ( nodeVar564 * 0.019 ) + ( nodeVar3.y * 0.06 ) ), ( v_positionWorld.y * 0.0045 ) ) );
	let nodeConst13 = mix( vec3<f32>( 0.062, 0.066, 0.03 ), vec3<f32>( 0.125, 0.115, 0.055 ), nodeVar4.x );
	let nodeConst14 = mix( ( ( ( ( ( ( mix( vec3<f32>( 0.115, 0.11, 0.1 ), vec3<f32>( 0.235, 0.215, 0.18 ), ( abs( ( fract( ( ( ( nodeVar3.x * 3.0 ) + ( v_positionWorld.y * 0.55 ) ) + ( nodeVar4.x * 0.9 ) ) ) - 0.5 ) ) * 2.0 ) ) * vec3<f32>( ( ( nodeVar4.w * 0.5 ) + 0.7 ) ) ) * vec3<f32>( ( 1.0 - ( nodeConst8 * 0.25 ) ) ) ) * vec3<f32>( ( 1.0 - ( nodeConst11 * 0.35 ) ) ) ) * vec3<f32>( ( 1.0 - ( ( smoothstep( 0.8, 0.94, nodeConst12 ) * ( 1.0 - smoothstep( 0.94, 1.0, nodeConst12 ) ) ) * 0.55 ) ) ) ) * vec3<f32>( ( 1.0 - ( smoothstep( 0.46, 0.66, nodeVar10.z ) * 0.5 ) ) ) ) * vec3<f32>( ( ( nodeVar3.y * 0.6 ) + 0.72 ) ) ), nodeConst13, ( ( ( smoothstep( 0.0, 0.12, nodeConst12 ) * ( 1.0 - smoothstep( 0.12, 0.26, nodeConst12 ) ) ) * smoothstep( 0.42, 0.56, nodeVar4.x ) ) * 0.8 ) );
	EmissiveColor = ( ( ( nodeVar425 * vec3<f32>( 0.55 ) ) + ( ( ( ( ( ( ( mix( mix( vec3<f32>( 1.0, 0.6, 0.31 ), vec3<f32>( 1.0, 0.83, 0.62 ), step( 0.5, fract( ( nodeConst27 * 37.0 ) ) ) ), mix( vec3<f32>( 0.62, 0.86, 1.0 ), vec3<f32>( 1.0, 0.24, 0.12 ), step( 0.6, fract( ( nodeConst27 * 83.0 ) ) ) ), step( 0.88, fract( ( nodeConst27 * 113.0 ) ) ) ) * mix( vec3<f32>( 1.0, 0.84, 0.65 ), ( mix( vec3<f32>( 0.55, 0.36, 0.18 ), mix( vec3<f32>( 0.45, 0.14, 0.09 ), vec3<f32>( 0.25, 0.36, 0.32 ), step( 0.5, fract( ( nodeConst27 * 17.0 ) ) ) ), step( 0.4, fract( ( nodeConst27 * 31.0 ) ) ) ) * vec3<f32>( 0.72 ) ), ( ( step( 0.55, nodeConst305 ) * step( ( ( ( nodeConst54 * mix( sign( normalWorldGeometry.z ), ( - sign( normalWorldGeometry.x ) ), nodeConst52 ) ) * 0.5 ) + 0.5 ), ( floor( ( ( nodeConst305 * 7.0 ) + 0.5 ) ) * 0.1142857142857143 ) ) ) * ( 1.0 - nodeVar21 ) ) ) ) * vec3<f32>( ( ( fract( ( nodeConst27 * 29.0 ) ) * 0.65 ) + 0.35 ) ) ) * vec3<f32>( nodeConst38 ) ) * vec3<f32>( mix( mix( ( 1.0 - nodeConst55 ), nodeConst57, nodeVar21 ), ( ( ( nodeConst60 * 0.2 ) + 0.03 ) * mix( 1.0, 0.3, nodeVar21 ) ), nodeConst61 ) ) ) * vec3<f32>( step( 0.39, nodeConst27 ) ) ) * vec3<f32>( 0.72 ) ) * vec3<f32>( 0.55 ) ) ) + ( ( ( ( vec3<f32>( 1.0, 0.62, 0.3 ) * vec3<f32>( ( ( smoothstep( ( nodeConst306 * 1.5 ), ( nodeConst306 * 0.6 ), nodeConst307 ) * clamp( ( 0.16 / nodeConst306 ), 0.0, 1.0 ) ) * 2.4 ) ) ) + ( ( ( nodeConst14 * vec3<f32>( 1.0, 0.6, 0.3 ) ) * vec3<f32>( ( ( ( pow( smoothstep( 1.1, 0.0, nodeConst307 ), 2.0 ) * smoothstep( 0.0, 0.12, nodeConst17.x ) ) * smoothstep( 1.0, 0.88, nodeConst17.x ) ) * smoothstep( 1.0, 0.88, nodeConst17.y ) ) ) ) * vec3<f32>( 1.6 ) ) ) * vec3<f32>( ( ( nodeVar21 * step( fract( ( nodeConst27 * 23.0 ) ), 0.4999 ) ) * nodeVar24 ) ) ) * vec3<f32>( 0.55 ) ) );
	let nodeConst308 = max( vec4<f32>( ( vec3<f32>( 0.0, 0.0, 0.0 ) + EmissiveColor ), DiffuseColor.w ), vec4<f32>( 0.0 ) );
	Output = nodeConst308;

	// result

	output.color = nodeConst308;

	return output;

}

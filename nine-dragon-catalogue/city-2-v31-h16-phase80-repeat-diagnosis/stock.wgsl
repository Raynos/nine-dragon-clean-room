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
var<private> nodeVar30 : vec3<f32>;
var<private> nodeVar31 : vec3<f32>;
var<private> nodeVar32 : vec3<f32>;
var<private> nodeVar33 : vec3<f32>;
var<private> nodeVar34 : vec3<f32>;
var<private> nodeVar35 : vec3<f32>;
var<private> nodeVar36 : vec2<f32>;
var<private> nodeVar37 : f32;
var<private> nodeVar38 : f32;
var<private> nodeVar39 : f32;
var<private> nodeVar40 : f32;
var<private> nodeVar41 : f32;
var<private> nodeVar42 : vec3<f32>;
var<private> nodeVar43 : vec3<f32>;
var<private> nodeVar44 : vec3<f32>;
var<private> nodeVar45 : vec3<f32>;
var<private> nodeVar46 : vec3<f32>;
var<private> nodeVar47 : vec3<f32>;
var<private> nodeVar48 : vec3<f32>;
var<private> nodeVar49 : f32;
var<private> nodeVar50 : vec2<f32>;
var<private> nodeVar51 : f32;
var<private> nodeVar52 : f32;
var<private> nodeVar53 : f32;
var<private> nodeVar54 : f32;
var<private> nodeVar55 : f32;
var<private> nodeVar56 : f32;
var<private> nodeVar57 : f32;
var<private> nodeVar58 : f32;
var<private> nodeVar59 : f32;
var<private> nodeVar60 : f32;
var<private> nodeVar61 : f32;
var<private> limeRepair : f32;
var<private> nodeVar62 : vec3<f32>;
var<private> nodeVar63 : vec3<f32>;
var<private> nodeVar64 : vec3<f32>;
var<private> nodeVar65 : f32;
var<private> nodeVar66 : f32;
var<private> nodeVar67 : vec3<f32>;
var<private> nodeVar68 : vec4<f32>;
var<private> nodeVar69 : vec3<f32>;
var<private> nodeVar70 : f32;
var<private> nodeVar71 : f32;
var<private> nodeVar72 : f32;
var<private> sillRun : f32;
var<private> sillShadow : f32;
var<private> leakingJoint : f32;
var<private> nodeVar73 : f32;
var<private> nodeVar74 : vec3<f32>;
var<private> nodeVar75 : f32;
var<private> nodeVar76 : vec3<f32>;
var<private> nodeVar77 : vec3<f32>;
var<private> nodeVar78 : vec3<f32>;
var<private> nodeVar79 : vec3<f32>;
var<private> nodeVar80 : f32;
var<private> nodeVar81 : f32;
var<private> nodeVar82 : vec2<f32>;
var<private> nodeVar83 : vec2<f32>;
var<private> nodeVar84 : f32;
var<private> nodeVar85 : f32;
var<private> nodeVar86 : vec3<f32>;
var<private> nodeVar87 : vec3<f32>;
var<private> nodeVar88 : vec3<f32>;
var<private> nodeVar89 : vec3<f32>;
var<private> nodeVar90 : vec3<f32>;
var<private> nodeVar91 : vec3<f32>;
var<private> nodeVar92 : vec3<f32>;
var<private> nodeVar93 : vec3<f32>;
var<private> nodeVar94 : f32;
var<private> nodeVar95 : f32;
var<private> nodeVar96 : vec3<f32>;
var<private> nodeVar97 : vec3<f32>;
var<private> nodeVar98 : vec3<f32>;
var<private> nodeVar99 : vec4<f32>;
var<private> nodeVar100 : f32;
var<private> nodeVar101 : f32;
var<private> nodeVar102 : vec3<f32>;
var<private> nodeVar103 : vec3<f32>;
var<private> nodeVar104 : vec3<f32>;
var<private> nodeVar105 : vec2<f32>;
var<private> nodeVar106 : f32;
var<private> nodeVar107 : vec2<f32>;
var<private> nodeVar108 : f32;
var<private> nodeVar109 : f32;
var<private> nodeVar110 : f32;
var<private> nodeVar111 : f32;
var<private> nodeVar112 : f32;
var<private> nodeVar113 : vec4<f32>;
var<private> nodeVar114 : f32;
var<private> nodeVar115 : f32;
var<private> nodeVar116 : f32;
var<private> nodeVar117 : f32;
var<private> nodeVar118 : f32;
var<private> nodeVar119 : f32;
var<private> nodeVar120 : f32;
var<private> nodeVar121 : f32;
var<private> nodeVar122 : f32;
var<private> nodeVar123 : f32;
var<private> nodeVar124 : f32;
var<private> nodeVar125 : f32;
var<private> nodeVar126 : f32;
var<private> nodeVar127 : f32;
var<private> nodeVar128 : vec3<f32>;
var<private> nodeVar129 : f32;
var<private> nodeVar130 : f32;
var<private> nodeVar131 : vec3<f32>;
var<private> nodeVar132 : vec3<f32>;
var<private> nodeVar133 : vec3<f32>;
var<private> nodeVar134 : vec3<f32>;
var<private> nodeVar135 : f32;
var<private> nodeVar136 : vec3<f32>;
var<private> nodeVar137 : vec3<f32>;
var<private> nodeVar138 : vec3<f32>;
var<private> nodeVar139 : f32;
var<private> nodeVar140 : f32;
var<private> nodeVar141 : vec3<f32>;
var<private> nodeVar142 : vec3<f32>;
var<private> nodeVar143 : vec3<f32>;
var<private> nodeVar144 : vec3<f32>;
var<private> nodeVar145 : vec3<f32>;
var<private> nodeVar146 : vec2<f32>;
var<private> nodeVar147 : f32;
var<private> nodeVar148 : f32;
var<private> nodeVar149 : f32;
var<private> nodeVar150 : f32;
var<private> nodeVar151 : f32;
var<private> nodeVar152 : f32;
var<private> nodeVar153 : f32;
var<private> nodeVar154 : f32;
var<private> nodeVar155 : f32;
var<private> nodeVar156 : f32;
var<private> nodeVar157 : f32;
var<private> nodeVar158 : f32;
var<private> nodeVar159 : f32;
var<private> nodeVar160 : f32;
var<private> nodeVar161 : f32;
var<private> nodeVar162 : f32;
var<private> nodeVar163 : f32;
var<private> nodeVar164 : f32;
var<private> nodeVar165 : f32;
var<private> nodeVar166 : f32;
var<private> nodeVar167 : f32;
var<private> nodeVar168 : f32;
var<private> nodeVar169 : f32;
var<private> nodeVar170 : f32;
var<private> nodeVar171 : f32;
var<private> nodeVar172 : vec3<f32>;
var<private> nodeVar173 : vec2<f32>;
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
var<private> nodeVar192 : f32;
var<private> nodeVar193 : f32;
var<private> nodeVar194 : f32;
var<private> nodeVar195 : f32;
var<private> nodeVar196 : f32;
var<private> nodeVar197 : f32;
var<private> nodeVar198 : f32;
var<private> nodeVar199 : vec2<f32>;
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
var<private> nodeVar219 : f32;
var<private> nodeVar220 : f32;
var<private> nodeVar221 : f32;
var<private> nodeVar222 : f32;
var<private> nodeVar223 : f32;
var<private> nodeVar224 : f32;
var<private> nodeVar225 : vec3<f32>;
var<private> nodeVar226 : f32;
var<private> nodeVar227 : vec3<f32>;
var<private> nodeVar228 : vec3<f32>;
var<private> nodeVar229 : f32;
var<private> nodeVar230 : vec3<f32>;
var<private> nodeVar231 : vec2<f32>;
var<private> nodeVar232 : f32;
var<private> nodeVar233 : vec3<f32>;
var<private> nodeVar234 : f32;
var<private> nodeVar235 : f32;
var<private> nodeVar236 : vec3<f32>;
var<private> nodeVar237 : vec2<f32>;
var<private> nodeVar238 : f32;
var<private> nodeVar239 : vec3<f32>;
var<private> nodeVar240 : vec2<f32>;
var<private> nodeVar241 : f32;
var<private> nodeVar242 : f32;
var<private> nodeVar243 : vec3<f32>;
var<private> nodeVar244 : vec3<f32>;
var<private> nodeVar245 : f32;
var<private> nodeVar246 : f32;
var<private> nodeVar247 : f32;
var<private> nodeVar248 : vec3<f32>;
var<private> nodeVar249 : f32;
var<private> nodeVar250 : f32;
var<private> nodeVar251 : vec3<f32>;
var<private> nodeVar252 : vec3<f32>;
var<private> nodeVar253 : vec3<f32>;
var<private> nodeVar254 : vec2<f32>;
var<private> nodeVar255 : f32;
var<private> nodeVar256 : vec2<f32>;
var<private> nodeVar257 : f32;
var<private> nodeVar258 : f32;
var<private> nodeVar259 : f32;
var<private> nodeVar260 : f32;
var<private> nodeVar261 : f32;
var<private> nodeVar262 : f32;
var<private> nodeVar263 : f32;
var<private> nodeVar264 : f32;
var<private> nodeVar265 : f32;
var<private> nodeVar266 : f32;
var<private> nodeVar267 : f32;
var<private> nodeVar268 : f32;
var<private> nodeVar269 : f32;
var<private> nodeVar270 : f32;
var<private> nodeVar271 : f32;
var<private> nodeVar272 : f32;
var<private> nodeVar273 : f32;
var<private> nodeVar274 : f32;
var<private> nodeVar275 : f32;
var<private> nodeVar276 : vec3<f32>;
var<private> nodeVar277 : f32;
var<private> nodeVar278 : f32;
var<private> nodeVar279 : vec3<f32>;
var<private> nodeVar280 : vec3<f32>;
var<private> nodeVar281 : vec3<f32>;
var<private> nodeVar282 : vec3<f32>;
var<private> nodeVar283 : f32;
var<private> nodeVar284 : vec3<f32>;
var<private> nodeVar285 : vec3<f32>;
var<private> nodeVar286 : f32;
var<private> nodeVar287 : vec3<f32>;
var<private> nodeVar288 : vec3<f32>;
var<private> nodeVar289 : vec3<f32>;
var<private> nodeVar290 : vec3<f32>;
var<private> nodeVar291 : vec3<f32>;
var<private> nodeVar292 : vec2<f32>;
var<private> nodeVar293 : f32;
var<private> nodeVar294 : f32;
var<private> nodeVar295 : f32;
var<private> nodeVar296 : f32;
var<private> nodeVar297 : f32;
var<private> nodeVar298 : f32;
var<private> nodeVar299 : f32;
var<private> nodeVar300 : f32;
var<private> nodeVar301 : f32;
var<private> nodeVar302 : f32;
var<private> nodeVar303 : f32;
var<private> nodeVar304 : f32;
var<private> nodeVar305 : f32;
var<private> nodeVar306 : f32;
var<private> nodeVar307 : f32;
var<private> nodeVar308 : f32;
var<private> nodeVar309 : f32;
var<private> nodeVar310 : f32;
var<private> nodeVar311 : f32;
var<private> nodeVar312 : f32;
var<private> nodeVar313 : f32;
var<private> nodeVar314 : f32;
var<private> nodeVar315 : f32;
var<private> nodeVar316 : f32;
var<private> nodeVar317 : f32;
var<private> nodeVar318 : vec3<f32>;
var<private> nodeVar319 : vec2<f32>;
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
var<private> nodeVar338 : f32;
var<private> nodeVar339 : f32;
var<private> nodeVar340 : f32;
var<private> nodeVar341 : f32;
var<private> nodeVar342 : f32;
var<private> nodeVar343 : f32;
var<private> nodeVar344 : f32;
var<private> nodeVar345 : vec2<f32>;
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
var<private> nodeVar365 : f32;
var<private> nodeVar366 : f32;
var<private> nodeVar367 : f32;
var<private> nodeVar368 : f32;
var<private> nodeVar369 : f32;
var<private> nodeVar370 : f32;
var<private> nodeVar371 : vec3<f32>;
var<private> nodeVar372 : f32;
var<private> nodeVar373 : vec3<f32>;
var<private> nodeVar374 : vec3<f32>;
var<private> nodeVar375 : f32;
var<private> nodeVar376 : vec3<f32>;
var<private> nodeVar377 : vec2<f32>;
var<private> nodeVar378 : f32;
var<private> nodeVar379 : vec3<f32>;
var<private> nodeVar380 : f32;
var<private> nodeVar381 : f32;
var<private> nodeVar382 : vec3<f32>;
var<private> nodeVar383 : vec2<f32>;
var<private> nodeVar384 : f32;
var<private> nodeVar385 : vec3<f32>;
var<private> nodeVar386 : vec2<f32>;
var<private> nodeVar387 : f32;
var<private> nodeVar388 : f32;
var<private> nodeVar389 : vec3<f32>;
var<private> nodeVar390 : vec3<f32>;
var<private> nodeVar391 : f32;
var<private> nodeVar392 : f32;
var<private> nodeVar393 : f32;
var<private> nodeVar394 : vec2<f32>;
var<private> nodeVar395 : f32;
var<private> nodeVar396 : f32;
var<private> nodeVar397 : f32;
var<private> nodeVar398 : f32;
var<private> nodeVar399 : f32;
var<private> nodeVar400 : f32;
var<private> nodeVar401 : vec3<f32>;
var<private> nodeVar402 : vec3<f32>;
var<private> nodeVar403 : vec3<f32>;
var<private> nodeVar404 : vec3<f32>;
var<private> Metalness : f32;
var<private> Roughness : f32;
var<private> normalViewGeometry : vec3<f32>;
var<private> SpecularColor : vec3<f32>;
var<private> SpecularColorBlended : vec3<f32>;
var<private> SpecularF90 : f32;
var<private> DiffuseContribution : vec3<f32>;
var<private> EmissiveColor : vec3<f32>;
var<private> nodeVar405 : vec3<f32>;
var<private> nodeVar406 : vec3<f32>;
var<private> nodeVar407 : f32;
var<private> nodeVar408 : f32;
var<private> nodeVar409 : vec3<f32>;
var<private> nodeVar410 : vec3<f32>;
var<private> nodeVar411 : vec3<f32>;
var<private> nodeVar412 : vec3<f32>;
var<private> nodeVar413 : vec3<f32>;
var<private> nodeVar414 : vec3<f32>;
var<private> nodeVar415 : f32;
var<private> nodeVar416 : f32;
var<private> nodeVar417 : f32;
var<private> nodeVar418 : vec4<f32>;
var<private> nodeVar419 : vec4<f32>;
var<private> nodeVar420 : vec2<f32>;
var<private> roomDepth : f32;
var<private> roomHit : vec3<f32>;
var<private> nodeVar421 : vec3<f32>;
var<private> nodeVar422 : vec3<f32>;
var<private> nodeVar423 : f32;
var<private> nodeVar424 : vec4<f32>;
var<private> nodeVar425 : vec4<f32>;
var<private> nodeVar426 : vec2<f32>;
var<private> nodeVar427 : f32;
var<private> nodeVar428 : vec3<f32>;
var<private> nodeVar429 : vec3<f32>;
var<private> nodeVar430 : vec3<f32>;
var<private> nodeVar431 : vec3<f32>;
var<private> nodeVar432 : vec3<f32>;
var<private> nodeVar433 : vec3<f32>;
var<private> nodeVar434 : f32;
var<private> nodeVar435 : f32;
var<private> nodeVar436 : f32;
var<private> nodeVar437 : vec3<f32>;
var<private> nodeVar438 : f32;
var<private> nodeVar439 : f32;
var<private> nodeVar440 : vec3<f32>;
var<private> nodeVar441 : vec3<f32>;
var<private> nodeVar442 : vec3<f32>;
var<private> nodeVar443 : vec2<f32>;
var<private> nodeVar444 : f32;
var<private> nodeVar445 : vec2<f32>;
var<private> nodeVar446 : f32;
var<private> nodeVar447 : f32;
var<private> nodeVar448 : f32;
var<private> nodeVar449 : f32;
var<private> nodeVar450 : f32;
var<private> nodeVar451 : f32;
var<private> nodeVar452 : f32;
var<private> nodeVar453 : f32;
var<private> nodeVar454 : f32;
var<private> nodeVar455 : f32;
var<private> nodeVar456 : f32;
var<private> nodeVar457 : f32;
var<private> nodeVar458 : f32;
var<private> nodeVar459 : f32;
var<private> nodeVar460 : f32;
var<private> nodeVar461 : f32;
var<private> nodeVar462 : f32;
var<private> nodeVar463 : f32;
var<private> nodeVar464 : f32;
var<private> nodeVar465 : vec3<f32>;
var<private> nodeVar466 : f32;
var<private> nodeVar467 : f32;
var<private> nodeVar468 : vec3<f32>;
var<private> nodeVar469 : vec3<f32>;
var<private> nodeVar470 : vec3<f32>;
var<private> nodeVar471 : vec3<f32>;
var<private> nodeVar472 : f32;
var<private> nodeVar473 : vec3<f32>;
var<private> nodeVar474 : vec3<f32>;
var<private> nodeVar475 : vec3<f32>;
var<private> nodeVar476 : vec3<f32>;
var<private> nodeVar477 : vec3<f32>;
var<private> nodeVar478 : vec3<f32>;
var<private> nodeVar479 : vec3<f32>;
var<private> nodeVar480 : vec2<f32>;
var<private> nodeVar481 : f32;
var<private> nodeVar482 : f32;
var<private> nodeVar483 : f32;
var<private> nodeVar484 : f32;
var<private> nodeVar485 : f32;
var<private> nodeVar486 : f32;
var<private> nodeVar487 : f32;
var<private> nodeVar488 : f32;
var<private> nodeVar489 : f32;
var<private> nodeVar490 : f32;
var<private> nodeVar491 : f32;
var<private> nodeVar492 : f32;
var<private> nodeVar493 : f32;
var<private> nodeVar494 : f32;
var<private> nodeVar495 : f32;
var<private> nodeVar496 : f32;
var<private> nodeVar497 : f32;
var<private> nodeVar498 : f32;
var<private> nodeVar499 : f32;
var<private> nodeVar500 : f32;
var<private> nodeVar501 : f32;
var<private> nodeVar502 : f32;
var<private> nodeVar503 : f32;
var<private> nodeVar504 : f32;
var<private> nodeVar505 : f32;
var<private> nodeVar506 : f32;
var<private> nodeVar507 : f32;
var<private> nodeVar508 : f32;
var<private> nodeVar509 : f32;
var<private> nodeVar510 : vec2<f32>;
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
var<private> nodeVar533 : f32;
var<private> nodeVar534 : f32;
var<private> nodeVar535 : f32;
var<private> nodeVar536 : vec2<f32>;
var<private> nodeVar537 : f32;
var<private> nodeVar538 : vec3<f32>;
var<private> nodeVar539 : f32;
var<private> nodeVar540 : vec3<f32>;
var<private> nodeVar541 : f32;
var<private> nodeVar542 : f32;
var<private> nodeVar543 : f32;
var<private> nodeVar544 : f32;
var<private> nodeVar545 : f32;
var<private> nodeVar546 : f32;
var<private> nodeVar547 : f32;
var<private> nodeVar548 : f32;
var<private> nodeVar549 : f32;
var<private> nodeVar550 : vec2<f32>;
var<private> nodeVar551 : f32;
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
	@location( 5 ) nodeVarying9 : vec4<f32> ) -> OutputStruct {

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

		let nodeConst78 = ( ( nodeConst3 > 63.5 ) && ( nodeConst3 < 79.5 ) );
		let nodeConst79 = ( nodeConst3 > 79.5 );

		if ( ( nodeConst78 || nodeConst79 ) ) {

			normalWorldGeometry = normalize( v_normalWorldGeometry );
			let nodeConst5 = abs( normalWorldGeometry );
			let nodeConst6 = ( nodeConst5.y > 0.6 );

			if ( nodeConst6 ) {

				let nodeConst80 = ( nodeVarying9 * vec4<f32>( 255.0 ) );
				let nodeConst81 = floor( ( nodeConst80.w + 0.5 ) );
				let nodeConst82 = fract( ( fn5( u32( ( ( nodeConst81 * 17.0 ) + 4100.0 ) ) ) * 3.0 ) );

				if ( ( ( nodeConst82 * 6.0 ) > 5.0 ) ) {

					nodeVar31 = vec3<f32>( 0.44, 0.3, 0.17 );

				} else {


					if ( ( ( nodeConst82 * 6.0 ) > 4.0 ) ) {

						nodeVar32 = vec3<f32>( 0.16, 0.26, 0.36 );

					} else {


						if ( ( ( nodeConst82 * 6.0 ) > 3.0 ) ) {

							nodeVar33 = vec3<f32>( 0.36, 0.34, 0.3 );

						} else {


							if ( ( ( nodeConst82 * 6.0 ) > 2.0 ) ) {

								nodeVar34 = vec3<f32>( 0.21, 0.2, 0.19 );

							} else {


								if ( ( ( nodeConst82 * 6.0 ) > 1.0 ) ) {

									nodeVar35 = vec3<f32>( 0.2, 0.3, 0.22 );

								} else {

									nodeVar35 = vec3<f32>( 0.42, 0.16, 0.1 );

								}

								nodeVar34 = nodeVar35;

							}

							nodeVar33 = nodeVar34;

						}

						nodeVar32 = nodeVar33;

					}

					nodeVar31 = nodeVar32;

				}

				let nodeConst83 = ( v_positionWorld.xz / vec2<f32>( 1.1, 4.2 ) );
				let nodeConst84 = floor( nodeConst83 );
				let nodeConst85 = fn5( u32( ( ( ( ( nodeConst84.x * 7.0 ) + ( nodeConst84.y * 131.0 ) ) + nodeConst81 ) + 9000.0 ) ) );
				let nodeConst86 = fwidth( v_positionWorld.xz );
				let nodeConst87 = ( nodeConst86.x / 1.1 );
				let nodeConst88 = ( nodeConst86.y / 4.2 );
				let nodeConst89 = ( mix( mix( ( nodeUniform5.value[ i32( floor( ( nodeConst80.y + 0.5 ) ) ) ].xyz * vec3<f32>( 0.7 ) ), ( nodeVar31 * vec3<f32>( ( ( nodeConst85 * 0.45 ) + 0.78 ) ) ), ( ( smoothstep( 70.0, 300.0, v_positionWorld.y ) * 0.5 ) + 0.35 ) ), vec3<f32>( 0.13, 0.13, 0.135 ), ( step( 0.9, nodeConst85 ) * 0.7 ) ) * vec3<f32>( ( 1.0 - ( ( max( mix( ( 1.0 - smoothstep( 0.0175, ( nodeConst87 + 0.0175 ), abs( ( fract( nodeConst83.x ) - 0.5 ) ) ) ), 0.035, smoothstep( 0.25, 0.8, nodeConst87 ) ), mix( ( 1.0 - smoothstep( 0.006, ( nodeConst88 + 0.006 ), abs( ( fract( nodeConst83.y ) - 0.5 ) ) ) ), 0.012, smoothstep( 0.25, 0.8, nodeConst88 ) ) ) * smoothstep( 0.5, 0.1, ( fwidth( v_positionWorld.x ) + fwidth( v_positionWorld.z ) ) ) ) * 0.45 ) ) ) );

				if ( nodeConst6 ) {

					nodeVar36 = v_positionWorld.xz;

				} else {


					if ( ( nodeConst5.x > nodeConst5.z ) ) {

						nodeVar37 = v_positionWorld.z;

					} else {

						nodeVar37 = v_positionWorld.x;

					}

					nodeVar36 = vec2<f32>( nodeVar37, v_positionWorld.y );

				}

				let nodeConst7 = vec2<f32>( ( ( nodeVar36.x * 0.81 ) - ( nodeVar36.y * 0.59 ) ), ( ( nodeVar36.x * 0.59 ) + ( nodeVar36.y * 0.81 ) ) );
				nodeVar4 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 0.13 ) ) + vec2<f32>( 0.31, 0.17 ) ) );
				nodeVar3 = textureSample( nodeUniform0, nodeUniform0_sampler, ( nodeConst7 * vec2<f32>( 0.021 ) ) );
				nodeVar8 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 0.37 ) ) + vec2<f32>( 0.53, 0.29 ) ) );
				let nodeConst9 = smoothstep( 45.0, 6.0, length( ( v_positionWorld - render.cameraPosition ) ) );
				nodeVar9 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 1.9 ) ) + vec2<f32>( 0.17, 0.71 ) ) );
				let nodeConst10 = smoothstep( 18.0, 4.0, length( ( v_positionWorld - render.cameraPosition ) ) );
				let nodeConst11 = smoothstep( 0.4, 0.68, ( ( ( nodeVar3.x * 0.6 ) + ( nodeVar4.x * 0.4 ) ) + ( ( ( ( nodeVar8.y - 0.5 ) * nodeConst9 ) + ( ( nodeVar9.x - 0.5 ) * nodeConst10 ) ) * 0.2 ) ) );

				if ( ( nodeConst5.x > nodeConst5.z ) ) {

					nodeVar38 = v_positionWorld.z;

				} else {

					nodeVar38 = v_positionWorld.x;

				}

				nodeVar6 = textureSample( nodeUniform0, nodeUniform0_sampler, vec2<f32>( ( ( nodeVar38 * 0.053 ) + ( nodeVar4.y * 0.012 ) ), ( v_positionWorld.y * 0.011 ) ) );

				if ( nodeConst6 ) {

					nodeVar39 = 0.0;

				} else {

					nodeVar39 = 1.0;

				}

				let nodeConst8 = ( ( smoothstep( 0.5, 0.85, nodeVar6.z ) * smoothstep( 0.42, 0.62, mix( nodeVar3.y, nodeVar4.x, 0.45 ) ) ) * nodeVar39 );
				let nodeConst62 = ( mix( 1.0, ( ( nodeVar8.w * 0.34 ) + 0.8 ), nodeConst9 ) * mix( 1.0, ( ( ( nodeVar9.w * 0.3 ) + ( nodeVar9.x * 0.36 ) ) + 0.68 ), nodeConst10 ) );
				nodeVar30 = ( ( ( ( ( mix( nodeConst89, ( ( nodeConst89 * vec3<f32>( 1.35 ) ) + vec3<f32>( 0.05 ) ), ( smoothstep( 0.06, 0.015, abs( ( nodeVar4.x - 0.5 ) ) ) * 0.6 ) ) * vec3<f32>( ( 1.0 - ( smoothstep( 0.62, 0.72, ( ( nodeConst11 * 0.6 ) + ( nodeVar4.x * 0.45 ) ) ) * 0.35 ) ) ) ) * mix( vec3<f32>( 1.06, 1.05, 1.03 ), vec3<f32>( 0.6, 0.6, 0.56 ), nodeConst11 ) ) * vec3<f32>( ( 1.0 - ( nodeConst8 * 0.42 ) ) ) ) * vec3<f32>( ( ( nodeVar4.w * 0.16 ) + 0.92 ) ) ) * vec3<f32>( nodeConst62 ) );

			} else {

				let nodeConst80 = ( nodeVarying9 * vec4<f32>( 255.0 ) );
				let nodeConst90 = floor( nodeConst80.z );
				let nodeConst81 = floor( ( nodeConst80.w + 0.5 ) );
				let nodeConst91 = floor( ( nodeConst81 * 1.7 ) );
				let nodeConst92 = ( nodeConst3 > 79.5 );

				if ( nodeConst92 ) {

					nodeVar40 = ( v_positionWorld.y / 3.2 );

				} else {

					nodeVar40 = ( ( v_positionWorld.y / 3.0 ) - ( ( nodeConst3 - 64.0 ) / 12.0 ) );

				}

				let nodeConst93 = floor( nodeVar40 );
				nodeVar41 = fn5( u32( ( ( ( ( floor( ( ( nodeConst90 + nodeConst91 ) / 4.0 ) ) * 13.0 ) + ( floor( ( ( nodeConst93 + ( nodeConst81 * 3.0 ) ) / 7.0 ) ) * 71.0 ) ) + ( nodeConst81 * 29.0 ) ) + 1700.0 ) ) );
				let nodeConst94 = dot( nodeUniform5.value[ i32( floor( ( nodeConst80.y + 0.5 ) ) ) ].xyz, vec3<f32>( 0.3, 0.55, 0.15 ) );
				let nodeConst95 = fract( ( nodeVar41 * 7.0 ) );

				if ( ( ( nodeConst95 * 8.0 ) > 7.0 ) ) {

					nodeVar42 = vec3<f32>( 0.84, 0.84, 0.82 );

				} else {


					if ( ( ( nodeConst95 * 8.0 ) > 6.0 ) ) {

						nodeVar43 = vec3<f32>( 0.36, 0.68, 0.7 );

					} else {


						if ( ( ( nodeConst95 * 8.0 ) > 5.0 ) ) {

							nodeVar44 = vec3<f32>( 0.86, 0.42, 0.32 );

						} else {


							if ( ( ( nodeConst95 * 8.0 ) > 4.0 ) ) {

								nodeVar45 = vec3<f32>( 1.02, 0.94, 0.74 );

							} else {


								if ( ( ( nodeConst95 * 8.0 ) > 3.0 ) ) {

									nodeVar46 = vec3<f32>( 0.52, 0.72, 0.96 );

								} else {


									if ( ( ( nodeConst95 * 8.0 ) > 2.0 ) ) {

										nodeVar47 = vec3<f32>( 1.0, 0.6, 0.54 );

									} else {


										if ( ( ( nodeConst95 * 8.0 ) > 1.0 ) ) {

											nodeVar48 = vec3<f32>( 0.5, 0.82, 0.66 );

										} else {

											nodeVar48 = vec3<f32>( 1.02, 0.72, 0.36 );

										}

										nodeVar47 = nodeVar48;

									}

									nodeVar46 = nodeVar47;

								}

								nodeVar45 = nodeVar46;

							}

							nodeVar44 = nodeVar45;

						}

						nodeVar43 = nodeVar44;

					}

					nodeVar42 = nodeVar43;

				}

				let nodeConst96 = smoothstep( 70.0, 300.0, v_positionWorld.y );
				let nodeConst97 = mix( ( nodeUniform5.value[ i32( floor( ( nodeConst80.y + 0.5 ) ) ) ].xyz * vec3<f32>( ( ( fract( ( nodeVar41 * 19.0 ) ) * 0.35 ) + 0.62 ) ) ), ( ( vec3<f32>( max( nodeConst94, 0.16 ) ) * nodeVar42 ) * vec3<f32>( ( ( fract( ( nodeVar41 * 23.0 ) ) * 0.5 ) + 0.95 ) ) ), ( ( nodeConst96 * 0.6 ) + 0.32 ) );
				let nodeConst98 = ( ( v_positionWorld.xz - ( normalWorldGeometry.xz * vec2<f32>( 0.7 ) ) ) / vec2<f32>( 26.0 ) );
				let nodeConst99 = floor( vec2<f32>( ( nodeConst98.x + ( cos( ( nodeConst98.x * 2.3 ) ) * 0.16 ) ), ( nodeConst98.y + ( cos( ( nodeConst98.y * 2.3 ) ) * 0.16 ) ) ) );
				nodeVar49 = fn5( u32( ( ( ( ( nodeConst99.x + 400.0 ) * 131.0 ) + ( nodeConst99.y + 400.0 ) ) + 5200.0 ) ) );
				let nodeConst100 = ( mix( vec3<f32>( 1.12, 1.0, 0.84 ), vec3<f32>( 0.92, 1.0, 1.025 ), fract( ( nodeVar49 * 19.0 ) ) ) * vec3<f32>( ( ( dot( nodeConst97, vec3<f32>( 0.3, 0.55, 0.15 ) ) * 0.74 ) + 0.047 ) ) );

				if ( nodeConst6 ) {

					nodeVar50 = v_positionWorld.xz;

				} else {


					if ( ( nodeConst5.x > nodeConst5.z ) ) {

						nodeVar51 = v_positionWorld.z;

					} else {

						nodeVar51 = v_positionWorld.x;

					}

					nodeVar50 = vec2<f32>( nodeVar51, v_positionWorld.y );

				}

				let nodeConst7 = vec2<f32>( ( ( nodeVar50.x * 0.81 ) - ( nodeVar50.y * 0.59 ) ), ( ( nodeVar50.x * 0.59 ) + ( nodeVar50.y * 0.81 ) ) );
				nodeVar3 = textureSample( nodeUniform0, nodeUniform0_sampler, ( nodeConst7 * vec2<f32>( 0.021 ) ) );
				nodeVar4 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 0.13 ) ) + vec2<f32>( 0.31, 0.17 ) ) );
				nodeVar8 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 0.37 ) ) + vec2<f32>( 0.53, 0.29 ) ) );
				let nodeConst9 = smoothstep( 45.0, 6.0, length( ( v_positionWorld - render.cameraPosition ) ) );
				nodeVar9 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 1.9 ) ) + vec2<f32>( 0.17, 0.71 ) ) );
				let nodeConst10 = smoothstep( 18.0, 4.0, length( ( v_positionWorld - render.cameraPosition ) ) );
				let nodeConst11 = smoothstep( 0.4, 0.68, ( ( ( nodeVar3.x * 0.6 ) + ( nodeVar4.x * 0.4 ) ) + ( ( ( ( nodeVar8.y - 0.5 ) * nodeConst9 ) + ( ( nodeVar9.x - 0.5 ) * nodeConst10 ) ) * 0.2 ) ) );
				nodeVar52 = fn5( u32( ( ( ( ( nodeConst90 * 3.0 ) + ( nodeConst93 * 127.0 ) ) + ( nodeConst81 * 31.0 ) ) + 500.0 ) ) );
				let nodeConst101 = step( 0.1, fract( ( nodeVar52 * 17.0 ) ) );
				let nodeConst102 = max( fwidth( v_positionWorld.y ), 0.02 );

				if ( ( step( 0.8, fract( ( nodeVar52 * 53.0 ) ) ) > 0.5 ) ) {

					nodeVar53 = fract( ( nodeVar52 * 131.0 ) );

				} else {

					nodeVar53 = fract( ( nodeVar41 * 37.0 ) );

				}

				nodeVar54 = nodeVar53;
				let nodeConst103 = step( nodeVar54, 0.24 );
				let nodeConst104 = ( step( 0.24, nodeVar54 ) * step( nodeVar54, 0.5 ) );
				let nodeConst105 = ( step( 0.5, nodeVar54 ) * step( nodeVar54, 0.78 ) );
				let nodeConst106 = step( 0.78, nodeVar54 );
				nodeVar55 = ( ( ( ( ( nodeConst103 * 0.3 ) + ( nodeConst104 * 0.14 ) ) + ( nodeConst105 * 0.16 ) ) + ( nodeConst106 * 0.32 ) ) + ( fract( ( nodeVar41 * 91.0 ) ) * 0.06 ) );
				let nodeConst107 = fract( nodeConst80.z );
				nodeVar56 = ( ( ( ( nodeConst103 * 0.68 ) + ( nodeConst104 * 0.84 ) ) + ( nodeConst105 * 0.82 ) ) + ( nodeConst106 * 0.66 ) );
				nodeVar57 = ( max( ( nodeVar55 - nodeConst107 ), ( nodeConst107 - nodeVar56 ) ) * 2.9 );
				nodeVar58 = ( ( ( ( nodeConst103 * 1.3 ) + ( nodeConst104 * 0.92 ) ) + ( nodeConst105 * 0.12 ) ) + ( nodeConst106 * 0.8 ) );

				if ( nodeConst92 ) {

					nodeVar59 = 3.2;

				} else {

					nodeVar59 = 3.0;

				}

				let nodeConst108 = ( fract( nodeVar40 ) * nodeVar59 );
				nodeVar60 = ( 2.36 + ( fract( ( nodeVar41 * 57.0 ) ) * 0.2 ) );
				nodeVar61 = max( nodeVar57, max( ( nodeVar58 - nodeConst108 ), ( nodeConst108 - nodeVar60 ) ) );
				let nodeConst109 = smoothstep( mix( 0.5, 0.545, nodeConst9 ), mix( 0.6, 0.555, nodeConst9 ), ( ( ( nodeVar3.y * 0.7 ) + ( nodeVar4.y * 0.3 ) ) + ( ( ( ( nodeVar8.x - 0.5 ) * nodeConst9 ) + ( ( ( nodeVar9.x - 0.5 ) * nodeConst10 ) * 0.8 ) ) * 0.16 ) ) );
				limeRepair = ( ( step( 0.62, fract( ( nodeVar52 * 291.0 ) ) ) * nodeConst101 ) * smoothstep( ( nodeConst102 + 0.31 ), -0.08, ( nodeVar61 + ( ( nodeConst109 - 0.5 ) * 0.23 ) ) ) );
				let nodeConst110 = ( fract( ( ( ( nodeConst99.x + ( nodeConst99.y * 2.0 ) ) + 801.0 ) / 4.0 ) ) + 0.01 );

				if ( ( ( nodeConst110 * 4.0 ) > 3.0 ) ) {

					nodeVar62 = vec3<f32>( 0.25, 0.255, 0.275 );

				} else {


					if ( ( ( nodeConst110 * 4.0 ) > 2.0 ) ) {

						nodeVar63 = vec3<f32>( 0.13, 0.3, 0.3 );

					} else {


						if ( ( ( nodeConst110 * 4.0 ) > 1.0 ) ) {

							nodeVar64 = vec3<f32>( 0.3, 0.115, 0.07 );

						} else {

							nodeVar64 = vec3<f32>( 0.66, 0.6, 0.49 );

						}

						nodeVar63 = nodeVar64;

					}

					nodeVar62 = nodeVar63;

				}

				let nodeConst111 = max( fwidth( nodeConst80.z ), 0.004 );
				nodeVar65 = smoothstep( 0.07, 0.17, nodeConst111 );
				let nodeConst112 = mix( ( mix( nodeConst97, nodeConst100, ( ( ( ( fract( ( nodeVar41 * 71.0 ) ) * 0.19 ) + 0.42 ) + ( nodeConst11 * 0.21 ) ) * ( 1.0 - ( limeRepair * 0.68 ) ) ) ) * vec3<f32>( ( ( limeRepair * 0.22 ) + 0.99 ) ) ), ( ( nodeVar62 * vec3<f32>( ( ( fract( ( nodeVar49 * 31.0 ) ) * 0.7 ) + 0.65 ) ) ) * vec3<f32>( ( ( min( nodeConst94, 0.5 ) * 0.9 ) + 0.72 ) ) ), ( nodeVar65 * 0.84 ) );
				let nodeConst113 = ( nodeConst108 / 0.15 );
				let nodeConst114 = fwidth( nodeConst113 );

				if ( ( nodeConst5.x > nodeConst5.z ) ) {

					nodeVar66 = v_positionWorld.z;

				} else {

					nodeVar66 = v_positionWorld.x;

				}

				let nodeConst115 = ( ( nodeVar66 / 0.42 ) + ( tsl_mod_float( floor( nodeConst113 ), 2.0 ) * 0.5 ) );
				let nodeConst116 = fwidth( nodeConst115 );
				let nodeConst117 = floor( ( nodeConst81 * 1.7 ) );
				let nodeConst118 = fn5( u32( ( ( ( ( floor( ( ( nodeConst90 + nodeConst117 ) / 4.0 ) ) * 13.0 ) + ( floor( ( ( nodeConst93 + ( nodeConst81 * 3.0 ) ) / 7.0 ) ) * 71.0 ) ) + ( nodeConst81 * 29.0 ) ) + 1700.0 ) ) );
				nodeVar67 = vec3<f32>( 1.0, 1.0, 1.0 );
				nodeVar68 = vec4<f32>( ( nodeVar58 - nodeConst108 ), nodeVar57, ( nodeConst111 * 2.9 ), nodeConst102 );
				let nodeConst119 = ( 1.0 - nodeVar65 );
				nodeVar69 = vec3<f32>( nodeVar52, nodeConst11, ( ( ( nodeConst119 * nodeConst101 ) * ( 1.0 - nodeConst105 ) ) * smoothstep( -0.23, 0.025, ( nodeVar58 - nodeConst108 ) ) ) );

				if ( ( nodeVar69.z > 0.015 ) ) {

					nodeVar70 = max( nodeVar68.x, 0.0 );
					nodeVar71 = ( ( fract( ( nodeVar69.x * 59.0 ) ) * 0.064 ) + 0.035 );
					nodeVar72 = ( nodeVar71 + nodeVar68.z );
					sillRun = ( ( ( smoothstep( nodeVar72, 0.0, abs( ( ( nodeVar68.y + ( ( ( nodeVar69.y - 0.5 ) * 0.052 ) + ( ( fract( ( nodeVar69.x * 91.0 ) ) - 0.5 ) * 0.12 ) ) ) - 0.048 ) ) ) * ( nodeVar71 / nodeVar72 ) ) * smoothstep( ( ( fract( ( nodeVar69.x * 119.0 ) ) * 1.64 ) + 0.45 ), 0.03, nodeVar70 ) ) * ( ( nodeVar69.y * 0.79 ) + 0.39 ) );
					sillShadow = ( smoothstep( ( nodeVar68.w + 0.37 ), 0.01, nodeVar70 ) * smoothstep( ( nodeVar68.z + 0.17 ), -0.02, nodeVar68.y ) );
					nodeVar67 = ( vec3<f32>( 1.0 ) - min( ( ( ( ( vec3<f32>( 0.37, 0.57, 0.64 ) * vec3<f32>( sillRun ) ) + ( vec3<f32>( 0.46, 0.44, 0.4 ) * vec3<f32>( sillShadow ) ) ) * vec3<f32>( nodeVar69.z ) ) * vec3<f32>( smoothstep( ( - nodeVar68.w ), nodeVar68.w, nodeVar68.x ) ) ), vec3<f32>( 0.79 ) ) );
					

				}

				leakingJoint = ( ( smoothstep( ( ( nodeConst111 * 2.9 ) + 0.32 ), 0.01, ( ( abs( ( fract( ( ( ( ( nodeConst90 + nodeConst91 ) + nodeConst107 ) * 0.5 ) + 0.5 ) ) - 0.5 ) ) * 5.8 ) + ( ( nodeConst11 - 0.5 ) * 0.15 ) ) ) * ( ( nodeConst11 * 0.28 ) + 0.22 ) ) * nodeConst119 );
				let nodeConst120 = ( nodeVar55 + 0.04 );
				let nodeConst121 = ( nodeConst111 + 0.03 );
				let nodeConst122 = ( nodeVar56 - 0.04 );
				let nodeConst123 = ( nodeVar59 - 0.05 );
				let nodeConst124 = ( nodeVar59 + 1.0 );
				let nodeConst125 = ( fract( ( ( ( nodeConst90 + nodeConst117 ) + nodeConst107 ) / 4.0 ) ) * 4.0 );
				let nodeConst126 = ( nodeVar55 - 0.028 );
				let nodeConst127 = ( nodeVar56 + 0.028 );
				let nodeConst128 = ( nodeVar58 - 0.09 );
				let nodeConst129 = ( nodeVar60 + 0.07 );
				nodeVar73 = ( ( ( smoothstep( ( nodeVar55 - nodeConst111 ), ( nodeVar55 + nodeConst111 ), nodeConst107 ) * ( 1.0 - smoothstep( ( nodeVar56 - nodeConst111 ), ( nodeVar56 + nodeConst111 ), nodeConst107 ) ) ) * ( smoothstep( ( nodeVar58 - nodeConst102 ), ( nodeVar58 + nodeConst102 ), nodeConst108 ) * ( 1.0 - smoothstep( ( nodeVar60 - nodeConst102 ), ( nodeVar60 + nodeConst102 ), nodeConst108 ) ) ) ) * nodeConst101 );
				nodeVar74 = normalize( ( v_positionWorld - render.cameraPosition ) );
				nodeVar75 = min( abs( dot( nodeVar74, normalWorldGeometry ) ), 1.0 );
				let nodeConst130 = fract( ( nodeVar52 * 401.0 ) );

				if ( ( ( nodeConst130 * 5.0 ) > 4.0 ) ) {

					nodeVar76 = vec3<f32>( 0.72, 0.7, 0.64 );

				} else {


					if ( ( ( nodeConst130 * 5.0 ) > 3.0 ) ) {

						nodeVar77 = vec3<f32>( 0.72, 0.5, 0.12 );

					} else {


						if ( ( ( nodeConst130 * 5.0 ) > 2.0 ) ) {

							nodeVar78 = vec3<f32>( 0.1, 0.22, 0.5 );

						} else {


							if ( ( ( nodeConst130 * 5.0 ) > 1.0 ) ) {

								nodeVar79 = vec3<f32>( 0.08, 0.36, 0.3 );

							} else {

								nodeVar79 = vec3<f32>( 0.62, 0.1, 0.07 );

							}

							nodeVar78 = nodeVar79;

						}

						nodeVar77 = nodeVar78;

					}

					nodeVar76 = nodeVar77;

				}

				let nodeConst131 = ( nodeConst108 / 0.07 );
				let nodeConst132 = fwidth( nodeConst131 );
				let nodeConst133 = ( step( 0.64, fract( ( nodeVar52 * 211.0 ) ) ) * step( mix( nodeVar58, nodeVar60, ( ( fract( ( nodeVar52 * 311.0 ) ) * 0.7 ) + 0.1 ) ), nodeConst108 ) );
				nodeVar80 = ( ( nodeConst107 - nodeVar55 ) / ( nodeVar56 - nodeVar55 ) );
				let nodeConst134 = max( ( max( ( smoothstep( ( 0.32 - nodeConst111 ), ( 0.32 + nodeConst111 ), nodeVar80 ) * ( 1.0 - smoothstep( ( 0.35 - nodeConst111 ), ( 0.35 + nodeConst111 ), nodeVar80 ) ) ), ( smoothstep( ( 0.65 - nodeConst111 ), ( 0.65 + nodeConst111 ), nodeVar80 ) * ( 1.0 - smoothstep( ( 0.68 - nodeConst111 ), ( 0.68 + nodeConst111 ), nodeVar80 ) ) ) ) * nodeConst104 ), ( max( ( smoothstep( ( 0.485 - nodeConst111 ), ( 0.485 + nodeConst111 ), nodeVar80 ) * ( 1.0 - smoothstep( ( 0.515 - nodeConst111 ), ( 0.515 + nodeConst111 ), nodeVar80 ) ) ), ( smoothstep( ( 1.86 - nodeConst102 ), ( 1.86 + nodeConst102 ), nodeConst108 ) * ( 1.0 - smoothstep( ( 1.92 - nodeConst102 ), ( 1.92 + nodeConst102 ), nodeConst108 ) ) ) ) * max( nodeConst106, nodeConst105 ) ) );
				let nodeConst135 = ( nodeVar80 * 7.0 );
				let nodeConst136 = fwidth( nodeConst135 );
				let nodeConst137 = ( nodeConst108 / 0.5 );
				let nodeConst138 = fwidth( nodeConst137 );
				let nodeConst139 = ( max( mix( ( 1.0 - smoothstep( 0.1, ( nodeConst136 + 0.1 ), abs( ( fract( nodeConst135 ) - 0.5 ) ) ) ), 0.2, smoothstep( 0.25, 0.8, nodeConst136 ) ), mix( ( 1.0 - smoothstep( 0.05, ( nodeConst138 + 0.05 ), abs( ( fract( nodeConst137 ) - 0.5 ) ) ) ), 0.1, smoothstep( 0.25, 0.8, nodeConst138 ) ) ) * nodeConst103 );
				let nodeConst140 = ( nodeVar60 - 0.16 );
				let nodeConst141 = ( nodeVar60 + 0.1 );
				nodeVar81 = max( ( nodeConst111 * 2.9 ), nodeConst102 );
				nodeVar82 = vec2<f32>( ( ( nodeConst107 - ( ( nodeVar55 + nodeVar56 ) * 0.5 ) ) * 2.9 ), nodeConst108 );
				let nodeConst142 = dpdx( v_positionWorld );
				let nodeConst143 = - dpdy( v_positionWorld );
				let nodeConst144 = ( ( nodeConst142 * vec3<f32>( nodeConst143.y ) ) - ( nodeConst143 * vec3<f32>( nodeConst142.y ) ) );
				let nodeConst145 = ( nodeConst90 + nodeConst107 );
				nodeVar83 = ( vec2<f32>( ( ( dot( nodeVar74, nodeConst144 ) * sign( ( ( dpdx( nodeConst145 ) * nodeConst143.y ) - ( - dpdy( nodeConst145 ) * nodeConst142.y ) ) ) ) / max( length( nodeConst144 ), 1e-8 ) ), nodeVar74.y ) / vec2<f32>( max( nodeVar75, 0.09 ) ) );
				let nodeConst146 = ( nodeVar82 + ( nodeVar83 * vec2<f32>( 0.21 ) ) );
				nodeVar84 = smoothstep( 0.34, 0.085, nodeVar81 );
				nodeVar85 = mix( 1.0, smoothstep( nodeVar81, ( - nodeVar81 ), max( ( abs( nodeConst146.x ) - ( ( nodeVar56 - nodeVar55 ) * 1.45 ) ), max( ( nodeVar58 - nodeConst146.y ), ( nodeConst146.y - nodeVar60 ) ) ) ), nodeVar84 );
				let nodeConst147 = fract( ( nodeVar41 * 61.0 ) );

				if ( ( ( nodeConst147 * 5.0 ) > 4.0 ) ) {

					nodeVar86 = vec3<f32>( 0.72, 0.7, 0.64 );

				} else {


					if ( ( ( nodeConst147 * 5.0 ) > 3.0 ) ) {

						nodeVar87 = vec3<f32>( 0.72, 0.5, 0.12 );

					} else {


						if ( ( ( nodeConst147 * 5.0 ) > 2.0 ) ) {

							nodeVar88 = vec3<f32>( 0.1, 0.22, 0.5 );

						} else {


							if ( ( ( nodeConst147 * 5.0 ) > 1.0 ) ) {

								nodeVar89 = vec3<f32>( 0.08, 0.36, 0.3 );

							} else {

								nodeVar89 = vec3<f32>( 0.62, 0.1, 0.07 );

							}

							nodeVar88 = nodeVar89;

						}

						nodeVar87 = nodeVar88;

					}

					nodeVar86 = nodeVar87;

				}

				let nodeConst148 = mix( nodeVar86, nodeConst100, ( ( nodeConst11 * 0.24 ) + 0.13 ) );
				let nodeConst149 = ( nodeConst108 / 0.11 );
				let nodeConst150 = fwidth( nodeConst149 );
				let nodeConst151 = ( nodeVar55 - 0.17 );
				let nodeConst152 = ( nodeVar55 - 0.02 );
				let nodeConst153 = ( nodeVar56 + 0.02 );
				let nodeConst154 = ( nodeVar56 + 0.17 );
				let nodeConst155 = ( nodeVar58 - 0.03 );
				let nodeConst156 = ( nodeVar60 + 0.03 );
				let nodeConst157 = ( smoothstep( ( 0.06 - nodeConst111 ), ( 0.06 + nodeConst111 ), nodeConst107 ) * ( 1.0 - smoothstep( ( 0.94 - nodeConst111 ), ( 0.94 + nodeConst111 ), nodeConst107 ) ) );
				let nodeConst158 = ( nodeConst105 * nodeConst101 );
				let nodeConst159 = step( 0.45, fract( ( nodeVar41 * 83.0 ) ) );
				let nodeConst160 = ( ( nodeConst157 * ( smoothstep( ( 0.14 - nodeConst102 ), ( 0.14 + nodeConst102 ), nodeConst108 ) * ( 1.0 - smoothstep( ( 1.06 - nodeConst102 ), ( 1.06 + nodeConst102 ), nodeConst108 ) ) ) ) * nodeConst158 );
				let nodeConst161 = ( nodeConst107 * 26.0 );
				let nodeConst162 = fwidth( nodeConst161 );
				let nodeConst163 = max( max( mix( ( 1.0 - smoothstep( 0.12, ( nodeConst162 + 0.12 ), abs( ( fract( nodeConst161 ) - 0.5 ) ) ) ), 0.24, smoothstep( 0.25, 0.8, nodeConst162 ) ), ( smoothstep( ( 0.98 - nodeConst102 ), ( 0.98 + nodeConst102 ), nodeConst108 ) * ( 1.0 - smoothstep( ( 1.06 - nodeConst102 ), ( 1.06 + nodeConst102 ), nodeConst108 ) ) ) ), nodeConst159 );
				let nodeConst164 = fract( ( ( nodeVar52 * 77.0 ) + ( floor( ( nodeConst107 * 6.0 ) ) * 0.37 ) ) );
				let nodeConst165 = fract( ( nodeConst164 * 29.0 ) );

				if ( ( ( nodeConst165 * 5.0 ) > 4.0 ) ) {

					nodeVar90 = vec3<f32>( 0.72, 0.7, 0.64 );

				} else {


					if ( ( ( nodeConst165 * 5.0 ) > 3.0 ) ) {

						nodeVar91 = vec3<f32>( 0.72, 0.5, 0.12 );

					} else {


						if ( ( ( nodeConst165 * 5.0 ) > 2.0 ) ) {

							nodeVar92 = vec3<f32>( 0.1, 0.22, 0.5 );

						} else {


							if ( ( ( nodeConst165 * 5.0 ) > 1.0 ) ) {

								nodeVar93 = vec3<f32>( 0.08, 0.36, 0.3 );

							} else {

								nodeVar93 = vec3<f32>( 0.62, 0.1, 0.07 );

							}

							nodeVar92 = nodeVar93;

						}

						nodeVar91 = nodeVar92;

					}

					nodeVar90 = nodeVar91;

				}

				let nodeConst166 = ( nodeConst111 * 6.0 );
				let nodeConst167 = fract( ( nodeConst107 * 6.0 ) );
				let nodeConst168 = ( 1.02 - ( nodeConst164 * 0.6 ) );
				let nodeConst169 = ( ( ( ( ( ( smoothstep( ( 0.1 - nodeConst166 ), ( 0.1 + nodeConst166 ), nodeConst167 ) * ( 1.0 - smoothstep( ( 0.9 - nodeConst166 ), ( 0.9 + nodeConst166 ), nodeConst167 ) ) ) * ( smoothstep( ( nodeConst168 - nodeConst102 ), ( nodeConst168 + nodeConst102 ), nodeConst108 ) * ( 1.0 - smoothstep( ( 1.12 - nodeConst102 ), ( 1.12 + nodeConst102 ), nodeConst108 ) ) ) ) * step( 0.45, fract( ( nodeConst164 * 13.0 ) ) ) ) * step( 0.5, fract( ( nodeVar52 * 173.0 ) ) ) ) * nodeConst157 ) * nodeConst158 );
				let nodeConst170 = ( nodeConst111 + 0.01 );
				let nodeConst171 = ( ( step( 0.74, fract( ( nodeVar52 * 229.0 ) ) ) * ( nodeConst103 + nodeConst104 ) ) * nodeConst101 );
				let nodeConst172 = ( nodeConst108 / 0.09 );
				let nodeConst173 = fwidth( nodeConst172 );
				let nodeConst174 = ( nodeConst107 * 18.0 );
				let nodeConst175 = fwidth( nodeConst174 );
				let nodeConst176 = ( nodeVar55 - 0.06 );
				let nodeConst177 = ( nodeVar56 + 0.06 );
				let nodeConst178 = ( nodeVar60 + 0.06 );
				let nodeConst179 = ( nodeVar60 + 0.24 );
				let nodeConst180 = mix( mix( ( mix( mix( mix( ( mix( mix( mix( mix( ( ( ( ( mix( nodeConst112, mix( vec3<f32>( 0.2, 0.105, 0.075 ), vec3<f32>( 0.24, 0.22, 0.19 ), ( max( mix( ( 1.0 - smoothstep( 0.08, ( nodeConst114 + 0.08 ), abs( ( fract( nodeConst113 ) - 0.5 ) ) ) ), 0.16, smoothstep( 0.25, 0.8, nodeConst114 ) ), mix( ( 1.0 - smoothstep( 0.035, ( nodeConst116 + 0.035 ), abs( ( fract( nodeConst115 ) - 0.5 ) ) ) ), 0.07, smoothstep( 0.25, 0.8, nodeConst116 ) ) ) * ( ( nodeConst10 * 0.6 ) + 0.2 ) ) ), ( ( ( nodeConst109 * ( 1.0 - ( nodeVar65 * 0.8 ) ) ) * ( 1.0 - ( limeRepair * 0.65 ) ) ) * mix( 0.45, 0.8, fract( ( nodeConst118 * 73.0 ) ) ) ) ) * nodeVar67 ) * vec3<f32>( ( ( 1.0 - leakingJoint ) - ( ( smoothstep( 0.39, 0.035, ( nodeVar59 - nodeConst108 ) ) * nodeConst119 ) * 0.24 ) ) ) ) * vec3<f32>( ( 1.0 - ( ( ( ( ( smoothstep( ( nodeConst120 - nodeConst121 ), ( nodeConst120 + nodeConst121 ), nodeConst107 ) * ( 1.0 - smoothstep( ( nodeConst122 - nodeConst121 ), ( nodeConst122 + nodeConst121 ), nodeConst107 ) ) ) * smoothstep( 0.0, 1.1, nodeConst108 ) ) * step( nodeConst108, ( nodeVar58 - 0.08 ) ) ) * nodeConst101 ) * 0.34 ) ) ) ) * vec3<f32>( ( 1.0 - ( max( ( smoothstep( ( -0.1 - nodeConst102 ), ( -0.1 + nodeConst102 ), nodeConst108 ) * ( 1.0 - smoothstep( ( 0.14 - nodeConst102 ), ( 0.14 + nodeConst102 ), nodeConst108 ) ) ), ( smoothstep( ( nodeConst123 - nodeConst102 ), ( nodeConst123 + nodeConst102 ), nodeConst108 ) * ( 1.0 - smoothstep( ( nodeConst124 - nodeConst102 ), ( nodeConst124 + nodeConst102 ), nodeConst108 ) ) ) ) * ( ( nodeVar65 * 0.24 ) + 0.26 ) ) ) ) ), vec3<f32>( 0.1, 0.09, 0.085 ), ( max( ( smoothstep( ( -1.0 - nodeConst111 ), ( -1.0 + nodeConst111 ), nodeConst125 ) * ( 1.0 - smoothstep( ( 0.035 - nodeConst111 ), ( 0.035 + nodeConst111 ), nodeConst125 ) ) ), ( ( smoothstep( ( 2.02 - nodeConst111 ), ( 2.02 + nodeConst111 ), nodeConst125 ) * ( 1.0 - smoothstep( ( 2.05 - nodeConst111 ), ( 2.05 + nodeConst111 ), nodeConst125 ) ) ) * step( 0.5, fract( ( nodeConst118 * 41.0 ) ) ) ) ) * 0.75 ) ), mix( vec3<f32>( 0.3, 0.29, 0.27 ), ( nodeConst112 * vec3<f32>( 1.25 ) ), fract( ( nodeVar41 * 29.0 ) ) ), ( ( ( ( smoothstep( ( nodeConst126 - nodeConst111 ), ( nodeConst126 + nodeConst111 ), nodeConst107 ) * ( 1.0 - smoothstep( ( nodeConst127 - nodeConst111 ), ( nodeConst127 + nodeConst111 ), nodeConst107 ) ) ) * ( smoothstep( ( nodeConst128 - nodeConst102 ), ( nodeConst128 + nodeConst102 ), nodeConst108 ) * ( 1.0 - smoothstep( ( nodeConst129 - nodeConst102 ), ( nodeConst129 + nodeConst102 ), nodeConst108 ) ) ) ) * nodeConst101 ) * ( 1.0 - nodeVar73 ) ) ), mix( ( nodeConst112 * vec3<f32>( ( ( smoothstep( ( nodeVar58 + 0.3 ), nodeVar58, nodeConst108 ) * 0.45 ) + 0.155 ) ) ), ( mix( mix( ( ( mix( vec3<f32>( 0.022, 0.028, 0.036 ), vec3<f32>( 0.1, 0.125, 0.15 ), ( smoothstep( nodeVar58, nodeVar60, nodeConst108 ) * fract( ( nodeVar52 * 97.0 ) ) ) ) * vec3<f32>( 0.52 ) ) + ( ( vec3<f32>( 0.61, 0.74, 0.94 ) * vec3<f32>( ( ( ( smoothstep( -0.14, 0.33, nodeVar74.y ) * 0.061 ) + 0.015 ) + ( pow( ( 1.0 - nodeVar75 ), 4.0 ) * 0.18 ) ) ) ) * vec3<f32>( ( ( fract( ( nodeVar52 * 61.0 ) ) * 0.56 ) + 0.72 ) ) ) ), ( ( ( nodeVar76 * vec3<f32>( 0.55 ) ) + vec3<f32>( 0.12 ) ) * vec3<f32>( ( 1.0 - ( ( mix( ( 1.0 - smoothstep( 0.17, ( nodeConst132 + 0.17 ), abs( ( fract( nodeConst131 ) - 0.5 ) ) ) ), 0.34, smoothstep( 0.25, 0.8, nodeConst132 ) ) * nodeConst10 ) * 0.45 ) ) ) ), ( nodeConst133 * nodeConst119 ) ), vec3<f32>( 0.115, 0.108, 0.096 ), max( nodeConst134, ( nodeConst139 * 0.8 ) ) ) * vec3<f32>( ( 1.0 - ( max( ( smoothstep( ( nodeConst140 - nodeConst102 ), ( nodeConst140 + nodeConst102 ), nodeConst108 ) * ( 1.0 - smoothstep( ( nodeConst141 - nodeConst102 ), ( nodeConst141 + nodeConst102 ), nodeConst108 ) ) ), ( smoothstep( ( -0.1 - nodeConst111 ), ( -0.1 + nodeConst111 ), nodeVar80 ) * ( 1.0 - smoothstep( ( 0.06 - nodeConst111 ), ( 0.06 + nodeConst111 ), nodeVar80 ) ) ) ) * 0.53 ) ) ) ), nodeVar85 ), nodeVar73 ), ( ( ( nodeConst148 * vec3<f32>( ( ( nodeConst96 * 0.5 ) + 0.5 ) ) ) * vec3<f32>( ( 1.0 - ( mix( ( 1.0 - smoothstep( 0.15, ( nodeConst150 + 0.15 ), abs( ( fract( nodeConst149 ) - 0.5 ) ) ) ), 0.3, smoothstep( 0.25, 0.8, nodeConst150 ) ) * 0.4 ) ) ) ) * vec3<f32>( ( 1.0 - ( nodeConst11 * 0.3 ) ) ) ), ( ( ( ( max( ( smoothstep( ( nodeConst151 - nodeConst111 ), ( nodeConst151 + nodeConst111 ), nodeConst107 ) * ( 1.0 - smoothstep( ( nodeConst152 - nodeConst111 ), ( nodeConst152 + nodeConst111 ), nodeConst107 ) ) ), ( smoothstep( ( nodeConst153 - nodeConst111 ), ( nodeConst153 + nodeConst111 ), nodeConst107 ) * ( 1.0 - smoothstep( ( nodeConst154 - nodeConst111 ), ( nodeConst154 + nodeConst111 ), nodeConst107 ) ) ) ) * ( smoothstep( ( nodeConst155 - nodeConst102 ), ( nodeConst155 + nodeConst102 ), nodeConst108 ) * ( 1.0 - smoothstep( ( nodeConst156 - nodeConst102 ), ( nodeConst156 + nodeConst102 ), nodeConst108 ) ) ) ) * nodeConst106 ) * nodeConst101 ) * ( 1.0 - ( nodeVar65 * 0.8 ) ) ) ) * vec3<f32>( ( 1.0 - ( ( ( ( nodeConst157 * ( smoothstep( ( 1.06 - nodeConst102 ), ( 1.06 + nodeConst102 ), nodeConst108 ) * ( 1.0 - smoothstep( ( 2.75 - nodeConst102 ), ( 2.75 + nodeConst102 ), nodeConst108 ) ) ) ) * nodeConst158 ) * ( 1.0 - nodeVar73 ) ) * 0.38 ) ) ) ), mix( vec3<f32>( 0.07, 0.075, 0.075 ), ( mix( ( nodeConst112 * vec3<f32>( 1.2 ) ), nodeConst148, step( 0.5, fract( ( nodeVar41 * 89.0 ) ) ) ) * vec3<f32>( ( 1.0 - ( nodeConst11 * 0.35 ) ) ) ), nodeConst159 ), ( ( nodeConst160 * nodeConst163 ) * ( 1.0 - ( nodeVar65 * 0.6 ) ) ) ), vec3<f32>( 0.33, 0.32, 0.3 ), ( ( nodeConst157 * ( smoothstep( ( -0.02 - nodeConst102 ), ( -0.02 + nodeConst102 ), nodeConst108 ) * ( 1.0 - smoothstep( ( 0.16 - nodeConst102 ), ( 0.16 + nodeConst102 ), nodeConst108 ) ) ) ) * nodeConst158 ) ), ( ( nodeVar90 * vec3<f32>( 1.15 ) ) + vec3<f32>( 0.08 ) ), ( nodeConst169 * nodeConst119 ) ) * vec3<f32>( ( 1.0 - ( ( ( ( smoothstep( ( 0.6 - nodeConst170 ), ( 0.6 + nodeConst170 ), nodeConst107 ) * ( 1.0 - smoothstep( ( 0.64 - nodeConst170 ), ( 0.64 + nodeConst170 ), nodeConst107 ) ) ) * ( smoothstep( ( -1.0 - nodeConst102 ), ( -1.0 + nodeConst102 ), nodeConst108 ) * ( 1.0 - smoothstep( ( 0.3 - nodeConst102 ), ( 0.3 + nodeConst102 ), nodeConst108 ) ) ) ) * nodeConst171 ) * 0.4 ) ) ) ), ( ( vec3<f32>( 0.46, 0.46, 0.43 ) * vec3<f32>( ( 1.0 - ( ( mix( ( 1.0 - smoothstep( 0.2, ( nodeConst173 + 0.2 ), abs( ( fract( nodeConst172 ) - 0.5 ) ) ) ), 0.4, smoothstep( 0.25, 0.8, nodeConst173 ) ) * ( smoothstep( ( 0.54 - nodeConst111 ), ( 0.54 + nodeConst111 ), nodeConst107 ) * ( 1.0 - smoothstep( ( 0.68 - nodeConst111 ), ( 0.68 + nodeConst111 ), nodeConst107 ) ) ) ) * 0.6 ) ) ) ) * vec3<f32>( ( 1.0 - ( nodeConst11 * 0.4 ) ) ) ), ( ( ( smoothstep( ( 0.52 - nodeConst111 ), ( 0.52 + nodeConst111 ), nodeConst107 ) * ( 1.0 - smoothstep( ( 0.8 - nodeConst111 ), ( 0.8 + nodeConst111 ), nodeConst107 ) ) ) * ( smoothstep( ( 0.3 - nodeConst102 ), ( 0.3 + nodeConst102 ), nodeConst108 ) * ( 1.0 - smoothstep( ( 0.76 - nodeConst102 ), ( 0.76 + nodeConst102 ), nodeConst108 ) ) ) ) * nodeConst171 ) ), ( mix( vec3<f32>( 0.3, 0.33, 0.32 ), ( nodeConst148 * vec3<f32>( 0.8 ) ), step( 0.5, fract( ( nodeVar41 * 103.0 ) ) ) ) * vec3<f32>( ( 1.0 - ( mix( ( 1.0 - smoothstep( 0.15, ( nodeConst175 + 0.15 ), abs( ( fract( nodeConst174 ) - 0.5 ) ) ) ), 0.3, smoothstep( 0.25, 0.8, nodeConst175 ) ) * 0.3 ) ) ) ), ( ( ( ( ( ( smoothstep( ( nodeConst176 - nodeConst111 ), ( nodeConst176 + nodeConst111 ), nodeConst107 ) * ( 1.0 - smoothstep( ( nodeConst177 - nodeConst111 ), ( nodeConst177 + nodeConst111 ), nodeConst107 ) ) ) * ( smoothstep( ( nodeConst178 - nodeConst102 ), ( nodeConst178 + nodeConst102 ), nodeConst108 ) * ( 1.0 - smoothstep( ( nodeConst179 - nodeConst102 ), ( nodeConst179 + nodeConst102 ), nodeConst108 ) ) ) ) * step( 0.62, fract( ( nodeVar41 * 101.0 ) ) ) ) * ( 1.0 - nodeConst105 ) ) * nodeConst101 ) * ( 1.0 - ( nodeVar65 * 0.8 ) ) ) );
				let nodeConst181 = ( max( fwidth( nodeVar66 ), 0.02 ) * 0.5 );
				let nodeConst182 = ( nodeVar66 / 26.0 );
				nodeVar94 = ( ( fract( ( nodeConst182 + ( cos( ( nodeConst182 * 2.3 ) ) * 0.16 ) ) ) - 0.5 ) * 26.0 );
				let nodeConst183 = ( smoothstep( ( 12.2 - nodeConst181 ), ( 12.2 + nodeConst181 ), abs( nodeVar94 ) ) * nodeVar65 );
				let nodeConst184 = min( mix( nodeConst180, ( nodeConst180 * vec3<f32>( 0.09 ) ), nodeConst183 ), vec3<f32>( 0.9 ) );
				nodeVar6 = textureSample( nodeUniform0, nodeUniform0_sampler, vec2<f32>( ( ( nodeVar66 * 0.053 ) + ( nodeVar4.y * 0.012 ) ), ( v_positionWorld.y * 0.011 ) ) );

				if ( nodeConst6 ) {

					nodeVar95 = 0.0;

				} else {

					nodeVar95 = 1.0;

				}

				let nodeConst8 = ( ( smoothstep( 0.5, 0.85, nodeVar6.z ) * smoothstep( 0.42, 0.62, mix( nodeVar3.y, nodeVar4.x, 0.45 ) ) ) * nodeVar95 );
				let nodeConst62 = ( mix( 1.0, ( ( nodeVar8.w * 0.34 ) + 0.8 ), nodeConst9 ) * mix( 1.0, ( ( ( nodeVar9.w * 0.3 ) + ( nodeVar9.x * 0.36 ) ) + 0.68 ), nodeConst10 ) );
				nodeVar30 = mix( ( ( ( ( nodeConst184 * mix( vec3<f32>( 1.06, 1.05, 1.03 ), vec3<f32>( 0.6, 0.6, 0.56 ), nodeConst11 ) ) * vec3<f32>( ( 1.0 - ( nodeConst8 * 0.42 ) ) ) ) * vec3<f32>( ( ( nodeVar4.w * 0.16 ) + 0.92 ) ) ) * vec3<f32>( nodeConst62 ) ), ( nodeConst184 * vec3<f32>( 0.84 ) ), ( nodeVar65 * 0.75 ) );

			}

			nodeVar29 = nodeVar30;

		} else {


			if ( ( nodeConst3 > 15.5 ) ) {

				let nodeConst185 = ( nodeConst3 == 24.0 );

				if ( ( ( nodeConst185 || ( nodeConst3 == 29.0 ) ) || ( nodeConst3 == 30.0 ) ) ) {


					if ( nodeConst185 ) {

						let nodeConst80 = ( nodeVarying9 * vec4<f32>( 255.0 ) );
						nodeVar99 = vec4<f32>( ( nodeUniform5.value[ i32( floor( ( nodeConst80.y + 0.5 ) ) ) ].xyz * vec3<f32>( 0.45 ) ), 0.0 );
						normalWorldGeometry = normalize( v_normalWorldGeometry );
						let nodeConst5 = abs( normalWorldGeometry );
						let nodeConst6 = ( nodeConst5.y > 0.6 );
						let nodeConst186 = floor( ( nodeConst80.w / 4.0 ) );

						if ( ( ( ( ( nodeConst3 == 24.0 ) && ( ! nodeConst6 ) ) && ( nodeConst186 > 0.5 ) ) && ( nodeConst186 < 31.5 ) ) ) {

							nodeVar100 = 1.0;

						} else {

							nodeVar100 = 0.0;

						}

						let nodeConst187 = floor( ( nodeConst80.z / 4.0 ) );
						let nodeConst188 = ( ( ( nodeConst80.z - ( nodeConst187 * 4.0 ) ) - 1.0 ) * 0.5 );
						let nodeConst189 = ( nodeConst186 > 31.5 );

						if ( nodeConst189 ) {

							nodeVar101 = 32.0;

						} else {

							nodeVar101 = 0.0;

						}

						let nodeConst190 = max( ( ( nodeConst186 - nodeVar101 ) / 6.0 ), 1.0 );
						let nodeConst191 = ( nodeConst190 * 3.4 );
						let nodeConst192 = max( floor( ( ( nodeConst191 / 2.7 ) + 0.5 ) ), 1.0 );
						let nodeConst193 = ( clamp( nodeConst188, 0.0, 0.9999 ) * nodeConst192 );
						let nodeConst194 = ( nodeConst191 / nodeConst192 );
						let nodeConst195 = ( fract( nodeConst193 ) * nodeConst194 );
						let nodeConst196 = ( ( ( nodeConst80.w - ( nodeConst186 * 4.0 ) ) - 1.0 ) * 0.5 );
						let nodeConst197 = ( nodeConst196 * 3.4 );

						if ( ( ( nodeVar100 * ( ( step( 0.11, nodeConst195 ) * step( nodeConst195, ( nodeConst194 - 0.11 ) ) ) * step( nodeConst197, 2.85 ) ) ) > 0.5 ) ) {

							let nodeConst198 = ( ( ( nodeConst187 * 11.0 ) + ( floor( nodeConst193 ) * 3.0 ) ) + tsl_mod_float( nodeConst187, 7.0 ) );

							if ( ( fn5( u32( ( nodeConst198 + 4.0 ) ) ) > 0.25 ) ) {

								let nodeConst199 = fn5( u32( ( nodeConst198 + 9.0 ) ) );

								if ( ( nodeConst199 < 0.3 ) ) {

									nodeVar102 = vec3<f32>( 0.13, 0.17, 0.145 );

								} else {


									if ( ( nodeConst199 < 0.5 ) ) {

										nodeVar103 = vec3<f32>( 0.22, 0.1, 0.065 );

									} else {


										if ( ( nodeConst199 < 0.72 ) ) {

											nodeVar104 = vec3<f32>( 0.12, 0.15, 0.185 );

										} else {

											nodeVar104 = vec3<f32>( 0.25, 0.245, 0.225 );

										}

										nodeVar103 = nodeVar104;

									}

									nodeVar102 = nodeVar103;

								}


								if ( nodeConst6 ) {

									nodeVar105 = v_positionWorld.xz;

								} else {


									if ( ( nodeConst5.x > nodeConst5.z ) ) {

										nodeVar106 = v_positionWorld.z;

									} else {

										nodeVar106 = v_positionWorld.x;

									}

									nodeVar105 = vec2<f32>( nodeVar106, v_positionWorld.y );

								}

								let nodeConst7 = vec2<f32>( ( ( nodeVar105.x * 0.81 ) - ( nodeVar105.y * 0.59 ) ), ( ( nodeVar105.x * 0.59 ) + ( nodeVar105.y * 0.81 ) ) );
								nodeVar4 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 0.13 ) ) + vec2<f32>( 0.31, 0.17 ) ) );
								nodeVar3 = textureSample( nodeUniform0, nodeUniform0_sampler, ( nodeConst7 * vec2<f32>( 0.021 ) ) );
								let nodeConst200 = ( ( nodeVar4.x * 0.6 ) + ( nodeVar3.y * 0.4 ) );
								let nodeConst201 = smoothstep( 0.35, 0.75, ( ( nodeConst200 * 0.75 ) + ( smoothstep( 0.9, 0.05, nodeConst197 ) * 0.45 ) ) );

								if ( nodeConst185 ) {

									let nodeConst202 = ( ( ( nodeConst195 - ( nodeConst194 * 0.5 ) ) / 0.5 ) + 1.0 );
									let nodeConst203 = floor( ( fn5( u32( ( ( ( nodeConst198 * 5.0 ) + ( floor( nodeConst202 ) * 3.0 ) ) + 200.0 ) ) ) * 7.99 ) );
									let nodeConst204 = ( ( ( nodeConst197 - 1.55 ) / 0.5 ) + 0.5 );
									nodeVar107 = vec2<f32>( ( ( tsl_mod_float( nodeConst203, 4.0 ) + fract( nodeConst202 ) ) / 4.0 ), ( 1.0 - ( ( ( floor( ( nodeConst203 / 4.0 ) ) + 8.0 ) + ( 1.0 - nodeConst204 ) ) / 10.0 ) ) );

								} else {


									if ( ( nodeConst190 < 1.45 ) ) {

										nodeVar108 = 1.0;

									} else {


										if ( ( nodeConst190 < 2.4 ) ) {

											nodeVar109 = 2.0;

										} else {

											nodeVar109 = 4.0;

										}

										nodeVar108 = nodeVar109;

									}


									if ( nodeConst189 ) {

										nodeVar110 = ( 1.0 - nodeConst196 );

									} else {

										nodeVar110 = nodeConst188;

									}

									let nodeConst205 = ( clamp( nodeVar110, 0.0, 0.999 ) * nodeVar108 );
									let nodeConst206 = floor( nodeConst205 );

									if ( nodeConst189 ) {

										let nodeConst207 = ( nodeConst190 / nodeVar108 );
										let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
										nodeVar111 = ( ( ( nodeConst188 - 0.5 ) / nodeConst208 ) + 0.5 );

									} else {

										let nodeConst207 = ( nodeConst190 / nodeVar108 );
										let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
										let nodeConst209 = ( ( ( ( fract( nodeConst205 ) - 0.5 ) * nodeConst207 ) / nodeConst208 ) + 0.5 );
										nodeVar111 = nodeConst209;

									}


									if ( nodeConst189 ) {

										let nodeConst207 = ( nodeConst190 / nodeVar108 );
										let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
										let nodeConst209 = ( ( ( ( fract( nodeConst205 ) - 0.5 ) * nodeConst207 ) / nodeConst208 ) + 0.5 );
										nodeVar112 = ( 1.0 - nodeConst209 );

									} else {

										let nodeConst207 = ( nodeConst190 / nodeVar108 );
										let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
										nodeVar112 = ( ( ( nodeConst196 - 0.5 ) / nodeConst208 ) + 0.5 );

									}

									nodeVar107 = vec2<f32>( ( ( ( ( 4.0 - nodeVar108 ) + nodeConst206 ) + nodeVar111 ) / 4.0 ), ( 1.0 - ( ( tsl_mod_float( nodeConst187, 8.0 ) + ( 1.0 - nodeVar112 ) ) / 10.0 ) ) );

								}

								nodeVar113 = textureSample( nodeUniform6, nodeUniform6_sampler, nodeVar107 );

								if ( nodeConst185 ) {

									let nodeConst202 = ( ( ( nodeConst195 - ( nodeConst194 * 0.5 ) ) / 0.5 ) + 1.0 );
									let nodeConst204 = ( ( ( nodeConst197 - 1.55 ) / 0.5 ) + 0.5 );
									nodeVar114 = ( ( ( ( step( 0.0, nodeConst202 ) * step( nodeConst202, 1.999 ) ) * step( abs( ( fract( nodeConst202 ) - 0.5 ) ), 0.44 ) ) * step( 0.0, nodeConst204 ) ) * step( nodeConst204, 1.0 ) );

								} else {


									if ( nodeConst189 ) {


										if ( ( nodeConst190 < 1.45 ) ) {

											nodeVar116 = 1.0;

										} else {


											if ( ( nodeConst190 < 2.4 ) ) {

												nodeVar117 = 2.0;

											} else {

												nodeVar117 = 4.0;

											}

											nodeVar116 = nodeVar117;

										}

										let nodeConst207 = ( nodeConst190 / nodeVar116 );
										let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
										nodeVar115 = ( ( ( nodeConst188 - 0.5 ) / nodeConst208 ) + 0.5 );

									} else {


										if ( nodeConst189 ) {

											nodeVar118 = ( 1.0 - nodeConst196 );

										} else {

											nodeVar118 = nodeConst188;

										}


										if ( ( nodeConst190 < 1.45 ) ) {

											nodeVar119 = 1.0;

										} else {


											if ( ( nodeConst190 < 2.4 ) ) {

												nodeVar120 = 2.0;

											} else {

												nodeVar120 = 4.0;

											}

											nodeVar119 = nodeVar120;

										}

										let nodeConst205 = ( clamp( nodeVar118, 0.0, 0.999 ) * nodeVar119 );
										let nodeConst207 = ( nodeConst190 / nodeVar119 );
										let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
										let nodeConst209 = ( ( ( ( fract( nodeConst205 ) - 0.5 ) * nodeConst207 ) / nodeConst208 ) + 0.5 );
										nodeVar115 = nodeConst209;

									}


									if ( nodeConst189 ) {


										if ( nodeConst189 ) {

											nodeVar122 = ( 1.0 - nodeConst196 );

										} else {

											nodeVar122 = nodeConst188;

										}


										if ( ( nodeConst190 < 1.45 ) ) {

											nodeVar123 = 1.0;

										} else {


											if ( ( nodeConst190 < 2.4 ) ) {

												nodeVar124 = 2.0;

											} else {

												nodeVar124 = 4.0;

											}

											nodeVar123 = nodeVar124;

										}

										let nodeConst205 = ( clamp( nodeVar122, 0.0, 0.999 ) * nodeVar123 );
										let nodeConst207 = ( nodeConst190 / nodeVar123 );
										let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
										let nodeConst209 = ( ( ( ( fract( nodeConst205 ) - 0.5 ) * nodeConst207 ) / nodeConst208 ) + 0.5 );
										nodeVar121 = ( 1.0 - nodeConst209 );

									} else {


										if ( ( nodeConst190 < 1.45 ) ) {

											nodeVar125 = 1.0;

										} else {


											if ( ( nodeConst190 < 2.4 ) ) {

												nodeVar126 = 2.0;

											} else {

												nodeVar126 = 4.0;

											}

											nodeVar125 = nodeVar126;

										}

										let nodeConst207 = ( nodeConst190 / nodeVar125 );
										let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
										nodeVar121 = ( ( ( nodeConst196 - 0.5 ) / nodeConst208 ) + 0.5 );

									}

									nodeVar114 = ( ( ( ( step( 0.0, nodeVar115 ) * step( nodeVar115, 1.0 ) ) * step( 0.0, nodeVar121 ) ) * step( nodeVar121, 1.0 ) ) * step( 0.5, nodeConst186 ) );

								}

								let nodeConst210 = ( nodeVar113.x * nodeVar114 );
								let nodeConst211 = fract( ( nodeConst197 / 0.115 ) );

								if ( ( nodeConst5.x > nodeConst5.z ) ) {

									nodeVar127 = v_positionWorld.z;

								} else {

									nodeVar127 = v_positionWorld.x;

								}

								let nodeConst212 = smoothstep( 0.09, 0.025, max( fwidth( nodeVar127 ), fwidth( v_positionWorld.y ) ) );
								nodeVar8 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 0.37 ) ) + vec2<f32>( 0.53, 0.29 ) ) );
								let nodeConst9 = smoothstep( 45.0, 6.0, length( ( v_positionWorld - render.cameraPosition ) ) );
								nodeVar9 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 1.9 ) ) + vec2<f32>( 0.17, 0.71 ) ) );
								let nodeConst10 = smoothstep( 18.0, 4.0, length( ( v_positionWorld - render.cameraPosition ) ) );
								let nodeConst11 = smoothstep( 0.4, 0.68, ( ( ( nodeVar3.x * 0.6 ) + ( nodeVar4.x * 0.4 ) ) + ( ( ( ( nodeVar8.y - 0.5 ) * nodeConst9 ) + ( ( nodeVar9.x - 0.5 ) * nodeConst10 ) ) * 0.2 ) ) );
								nodeVar99 = vec4<f32>( ( mix( ( mix( mix( nodeVar102, mix( vec3<f32>( 0.15, 0.06, 0.028 ), vec3<f32>( 0.24, 0.11, 0.045 ), nodeConst200 ), ( nodeConst201 * 0.85 ) ), vec3<f32>( 0.42, 0.39, 0.31 ), ( ( nodeConst210 * 0.75 ) * ( 1.0 - ( nodeConst201 * 0.8 ) ) ) ) * vec3<f32>( mix( 0.86, mix( 0.55, 1.12, ( smoothstep( 0.05, 0.5, nodeConst211 ) * smoothstep( 1.0, 0.8, nodeConst211 ) ) ), nodeConst212 ) ) ), vec3<f32>( 0.05, 0.048, 0.045 ), step( nodeConst197, 0.13 ) ) * vec3<f32>( ( 1.0 - ( nodeConst11 * 0.45 ) ) ) ), 0.0 );
								

							} else {

								let nodeConst213 = ( fn5( u32( ( nodeConst198 + 12.0 ) ) ) + 2.1 );
								let nodeConst214 = normalize( ( v_positionWorld - render.cameraPosition ) );
								let nodeConst215 = max( ( - dot( nodeConst214, normalWorldGeometry ) ), 0.06 );
								let nodeConst216 = ( nodeConst213 / nodeConst215 );
								let nodeConst217 = dot( nodeConst214, vec3<f32>( normalWorldGeometry.z, 0.0, ( - normalWorldGeometry.x ) ) );

								if ( ( nodeConst217 > 0.0 ) ) {

									nodeVar129 = ( ( nodeConst194 - 0.11 ) - nodeConst195 );

								} else {

									nodeVar129 = ( nodeConst195 - 0.11 );

								}

								let nodeConst218 = ( nodeVar129 / max( abs( nodeConst217 ), 0.001 ) );

								if ( ( nodeConst214.y > 0.0 ) ) {

									nodeVar130 = ( 2.85 - nodeConst197 );

								} else {

									nodeVar130 = nodeConst197;

								}

								let nodeConst219 = ( nodeVar130 / max( abs( nodeConst214.y ), 0.001 ) );

								if ( ( nodeConst216 < min( nodeConst218, nodeConst219 ) ) ) {

									let nodeConst220 = min( nodeConst216, min( nodeConst218, nodeConst219 ) );
									let nodeConst221 = vec3<f32>( ( nodeConst195 + ( nodeConst217 * nodeConst220 ) ), ( nodeConst197 + ( nodeConst214.y * nodeConst220 ) ), ( nodeConst215 * nodeConst220 ) );
									let nodeConst222 = ( nodeConst221.y / 0.42 );
									let nodeConst223 = ( fract( nodeConst222 ) - 0.1 );
									let nodeConst224 = floor( nodeConst222 );
									let nodeConst225 = ( ( nodeConst221.x / 0.17 ) + ( fn5( u32( ( nodeConst224 + nodeConst198 ) ) ) * 3.0 ) );
									let nodeConst226 = fn5( u32( ( ( ( floor( ( nodeConst225 / 3.4 ) ) + ( nodeConst224 * 57.0 ) ) + ( nodeConst198 * 7.0 ) ) + 1000.0 ) ) );
									let nodeConst227 = fn5( u32( ( nodeConst226 * 977.0 ) ) );

									if ( ( nodeConst227 < 0.4 ) ) {

										nodeVar131 = vec3<f32>( 0.34, 0.09, 0.05 );

									} else {


										if ( ( nodeConst227 < 0.55 ) ) {

											nodeVar132 = vec3<f32>( 0.4, 0.27, 0.08 );

										} else {


											if ( ( nodeConst227 < 0.72 ) ) {

												nodeVar133 = vec3<f32>( 0.12, 0.2, 0.12 );

											} else {


												if ( ( nodeConst227 < 0.88 ) ) {

													nodeVar134 = vec3<f32>( 0.42, 0.36, 0.25 );

												} else {

													nodeVar134 = vec3<f32>( 0.1, 0.17, 0.22 );

												}

												nodeVar133 = nodeVar134;

											}

											nodeVar132 = nodeVar133;

										}

										nodeVar131 = nodeVar132;

									}

									let nodeConst228 = abs( ( fract( nodeConst225 ) - 0.5 ) );

									if ( ( nodeConst5.x > nodeConst5.z ) ) {

										nodeVar135 = v_positionWorld.z;

									} else {

										nodeVar135 = v_positionWorld.x;

									}

									let nodeConst212 = smoothstep( 0.09, 0.025, max( fwidth( nodeVar135 ), fwidth( v_positionWorld.y ) ) );
									nodeVar128 = mix( vec3<f32>( 0.14, 0.095, 0.06 ), mix( mix( ( vec3<f32>( 0.1, 0.068, 0.042 ) * vec3<f32>( ( ( smoothstep( 0.9, 0.2, nodeConst223 ) * 0.7 ) + 0.45 ) ) ), ( ( nodeVar131 * vec3<f32>( 0.75 ) ) * vec3<f32>( ( ( nodeConst228 * -1.1 ) + 1.15 ) ) ), ( ( ( ( ( step( 0.0, nodeConst223 ) * step( nodeConst223, ( ( ( nodeConst226 * 0.4 ) + 0.34 ) - ( ( ( nodeConst228 * nodeConst228 ) * nodeConst228 ) * 1.6 ) ) ) ) * step( nodeConst228, ( ( nodeConst226 * 0.12 ) + 0.32 ) ) ) * step( 0.2, nodeConst227 ) ) * step( 0.07, fn5( u32( ( ( floor( nodeConst225 ) + ( nodeConst224 * 31.0 ) ) + nodeConst198 ) ) ) ) ) * step( 0.5, nodeConst224 ) ) ), vec3<f32>( 0.17, 0.1, 0.05 ), step( nodeConst223, 0.0 ) ), nodeConst212 );

								} else {


									if ( ( nodeConst218 < nodeConst219 ) ) {

										nodeVar136 = vec3<f32>( 0.2, 0.17, 0.125 );

									} else {


										if ( ( nodeConst214.y > 0.0 ) ) {

											nodeVar137 = vec3<f32>( 0.11, 0.095, 0.075 );

										} else {

											nodeVar137 = vec3<f32>( 0.13, 0.105, 0.085 );

										}

										nodeVar136 = nodeVar137;

									}

									nodeVar128 = nodeVar136;

								}

								nodeVar138 = nodeVar128;
								let nodeConst220 = min( nodeConst216, min( nodeConst218, nodeConst219 ) );
								let nodeConst221 = vec3<f32>( ( nodeConst195 + ( nodeConst217 * nodeConst220 ) ), ( nodeConst197 + ( nodeConst214.y * nodeConst220 ) ), ( nodeConst215 * nodeConst220 ) );
								let nodeConst229 = vec3<f32>( ( nodeConst194 * ( ( fn5( u32( ( nodeConst198 + 15.0 ) ) ) * 0.4 ) + 0.3 ) ), 2.3, ( nodeConst213 * 0.55 ) );
								let nodeConst230 = ( nodeConst221 - nodeConst229 );
								let nodeConst231 = dot( nodeConst230, nodeConst230 );
								nodeVar139 = ( 1.5 / ( ( ( ( nodeConst231 * nodeConst231 ) * 0.55 ) + nodeConst231 ) + 0.4 ) );
								let nodeConst232 = ( ( ( fn5( u32( ( nodeConst198 + 21.0 ) ) ) * 0.4 ) + 0.85 ) / nodeConst215 );
								let nodeConst233 = abs( ( ( nodeConst195 + ( nodeConst217 * nodeConst232 ) ) - ( nodeConst194 * ( ( fn5( u32( ( nodeConst198 + 22.0 ) ) ) * 0.45 ) + 0.2 ) ) ) );
								let nodeConst234 = ( nodeConst233 / 0.1 );
								let nodeConst235 = ( nodeConst197 + ( nodeConst214.y * nodeConst232 ) );
								let nodeConst236 = ( ( nodeConst235 - 1.58 ) / 0.135 );
								let nodeConst237 = ( ( max( step( ( ( nodeConst234 * nodeConst234 ) + ( nodeConst236 * nodeConst236 ) ), 1.0 ), step( nodeConst233, ( mix( 0.17, 0.23, smoothstep( 0.9, 1.3, nodeConst235 ) ) * smoothstep( 1.47, 1.36, nodeConst235 ) ) ) ) * step( nodeConst232, nodeConst220 ) ) * step( 0.25, fn5( u32( ( nodeConst198 + 23.0 ) ) ) ) );
								nodeVar138 = mix( nodeVar138, vec3<f32>( 0.07, 0.06, 0.06 ), nodeConst237 );
								nodeVar139 = mix( nodeVar139, 0.45, nodeConst237 );
								let nodeConst238 = ( 0.35 / nodeConst215 );
								let nodeConst239 = ( nodeConst197 + ( nodeConst214.y * nodeConst238 ) );
								let nodeConst240 = step( 0.8500000000000001, nodeConst239 );
								let nodeConst241 = ( ( step( nodeConst239, 0.92 ) * step( ( nodeConst195 + ( nodeConst217 * nodeConst238 ) ), ( nodeConst194 - 1.0 ) ) ) * step( nodeConst238, nodeConst220 ) );
								nodeVar138 = mix( nodeVar138, mix( vec3<f32>( 0.11, 0.06, 0.035 ), vec3<f32>( 0.3, 0.24, 0.17 ), nodeConst240 ), nodeConst241 );
								nodeVar139 = mix( nodeVar139, mix( 0.16, 1.0, nodeConst240 ), nodeConst241 );
								let nodeConst242 = ( nodeConst229.z / nodeConst215 );
								let nodeConst243 = ( ( nodeConst195 + ( nodeConst217 * nodeConst242 ) ) - nodeConst229.x );
								let nodeConst244 = ( ( nodeConst197 + ( nodeConst214.y * nodeConst242 ) ) - nodeConst229.y );
								let nodeConst245 = ( step( ( ( nodeConst243 * nodeConst243 ) + ( nodeConst244 * nodeConst244 ) ), 0.006 ) * step( nodeConst242, nodeConst220 ) );
								nodeVar99 = vec4<f32>( mix( nodeVar138, vec3<f32>( 1.0, 1.0, 1.0 ), nodeConst245 ), max( mix( nodeVar139, 4.0, nodeConst245 ), 0.02 ) );
								

							}

							

						}


						if ( ( nodeVar99.w > 0.0 ) ) {

							nodeVar140 = 0.25;

						} else {

							nodeVar140 = 1.0;

						}

						nodeVar98 = ( nodeVar99.xyz * vec3<f32>( nodeVar140 ) );

					} else {


						if ( ( nodeConst3 == 20.0 ) ) {

							let nodeConst80 = ( nodeVarying9 * vec4<f32>( 255.0 ) );
							let nodeConst187 = floor( ( nodeConst80.z / 4.0 ) );
							let nodeConst186 = floor( ( nodeConst80.w / 4.0 ) );
							let nodeConst246 = fn5( u32( ( ( nodeConst187 * 17.0 ) + nodeConst186 ) ) );
							let nodeConst247 = step( nodeConst246, 0.42 );

							if ( ( nodeConst247 > 0.5 ) ) {

								let nodeConst248 = fn5( u32( ( ( ( nodeConst187 * 3.0 ) + ( nodeConst186 * 7.0 ) ) + 40.0 ) ) );

								if ( ( nodeConst248 < 0.3 ) ) {

									nodeVar143 = vec3<f32>( 1.0, 0.36, 0.08 );

								} else {


									if ( ( nodeConst248 < 0.5 ) ) {

										nodeVar144 = vec3<f32>( 1.0, 0.1, 0.05 );

									} else {


										if ( ( nodeConst248 < 0.62 ) ) {

											nodeVar145 = vec3<f32>( 0.16, 0.8, 0.62 );

										} else {

											nodeVar145 = nodeUniform5.value[ i32( floor( ( nodeConst80.y + 0.5 ) ) ) ].xyz;

										}

										nodeVar144 = nodeVar145;

									}

									nodeVar143 = nodeVar144;

								}


								if ( nodeConst185 ) {

									let nodeConst188 = ( ( ( nodeConst80.z - ( nodeConst187 * 4.0 ) ) - 1.0 ) * 0.5 );
									let nodeConst189 = ( nodeConst186 > 31.5 );

									if ( nodeConst189 ) {

										nodeVar147 = 32.0;

									} else {

										nodeVar147 = 0.0;

									}

									let nodeConst190 = max( ( ( nodeConst186 - nodeVar147 ) / 6.0 ), 1.0 );
									let nodeConst191 = ( nodeConst190 * 3.4 );
									let nodeConst192 = max( floor( ( ( nodeConst191 / 2.7 ) + 0.5 ) ), 1.0 );
									let nodeConst193 = ( clamp( nodeConst188, 0.0, 0.9999 ) * nodeConst192 );
									let nodeConst198 = ( ( ( nodeConst187 * 11.0 ) + ( floor( nodeConst193 ) * 3.0 ) ) + tsl_mod_float( nodeConst187, 7.0 ) );
									let nodeConst194 = ( nodeConst191 / nodeConst192 );
									let nodeConst195 = ( fract( nodeConst193 ) * nodeConst194 );
									let nodeConst202 = ( ( ( nodeConst195 - ( nodeConst194 * 0.5 ) ) / 0.5 ) + 1.0 );
									let nodeConst203 = floor( ( fn5( u32( ( ( ( nodeConst198 * 5.0 ) + ( floor( nodeConst202 ) * 3.0 ) ) + 200.0 ) ) ) * 7.99 ) );
									let nodeConst196 = ( ( ( nodeConst80.w - ( nodeConst186 * 4.0 ) ) - 1.0 ) * 0.5 );
									let nodeConst197 = ( nodeConst196 * 3.4 );
									let nodeConst204 = ( ( ( nodeConst197 - 1.55 ) / 0.5 ) + 0.5 );
									nodeVar146 = vec2<f32>( ( ( tsl_mod_float( nodeConst203, 4.0 ) + fract( nodeConst202 ) ) / 4.0 ), ( 1.0 - ( ( ( floor( ( nodeConst203 / 4.0 ) ) + 8.0 ) + ( 1.0 - nodeConst204 ) ) / 10.0 ) ) );

								} else {

									let nodeConst189 = ( nodeConst186 > 31.5 );

									if ( nodeConst189 ) {

										nodeVar149 = 32.0;

									} else {

										nodeVar149 = 0.0;

									}

									let nodeConst190 = max( ( ( nodeConst186 - nodeVar149 ) / 6.0 ), 1.0 );

									if ( ( nodeConst190 < 1.45 ) ) {

										nodeVar148 = 1.0;

									} else {


										if ( ( nodeConst190 < 2.4 ) ) {

											nodeVar150 = 2.0;

										} else {

											nodeVar150 = 4.0;

										}

										nodeVar148 = nodeVar150;

									}


									if ( nodeConst189 ) {

										let nodeConst196 = ( ( ( nodeConst80.w - ( nodeConst186 * 4.0 ) ) - 1.0 ) * 0.5 );
										nodeVar151 = ( 1.0 - nodeConst196 );

									} else {

										let nodeConst188 = ( ( ( nodeConst80.z - ( nodeConst187 * 4.0 ) ) - 1.0 ) * 0.5 );
										nodeVar151 = nodeConst188;

									}

									let nodeConst205 = ( clamp( nodeVar151, 0.0, 0.999 ) * nodeVar148 );
									let nodeConst206 = floor( nodeConst205 );

									if ( nodeConst189 ) {

										let nodeConst188 = ( ( ( nodeConst80.z - ( nodeConst187 * 4.0 ) ) - 1.0 ) * 0.5 );
										let nodeConst207 = ( nodeConst190 / nodeVar148 );
										let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
										nodeVar152 = ( ( ( nodeConst188 - 0.5 ) / nodeConst208 ) + 0.5 );

									} else {

										let nodeConst207 = ( nodeConst190 / nodeVar148 );
										let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
										let nodeConst209 = ( ( ( ( fract( nodeConst205 ) - 0.5 ) * nodeConst207 ) / nodeConst208 ) + 0.5 );
										nodeVar152 = nodeConst209;

									}


									if ( nodeConst189 ) {

										let nodeConst207 = ( nodeConst190 / nodeVar148 );
										let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
										let nodeConst209 = ( ( ( ( fract( nodeConst205 ) - 0.5 ) * nodeConst207 ) / nodeConst208 ) + 0.5 );
										nodeVar153 = ( 1.0 - nodeConst209 );

									} else {

										let nodeConst196 = ( ( ( nodeConst80.w - ( nodeConst186 * 4.0 ) ) - 1.0 ) * 0.5 );
										let nodeConst207 = ( nodeConst190 / nodeVar148 );
										let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
										nodeVar153 = ( ( ( nodeConst196 - 0.5 ) / nodeConst208 ) + 0.5 );

									}

									nodeVar146 = vec2<f32>( ( ( ( ( 4.0 - nodeVar148 ) + nodeConst206 ) + nodeVar152 ) / 4.0 ), ( 1.0 - ( ( tsl_mod_float( nodeConst187, 8.0 ) + ( 1.0 - nodeVar153 ) ) / 10.0 ) ) );

								}

								nodeVar113 = textureSample( nodeUniform6, nodeUniform6_sampler, nodeVar146 );

								if ( nodeConst185 ) {

									let nodeConst188 = ( ( ( nodeConst80.z - ( nodeConst187 * 4.0 ) ) - 1.0 ) * 0.5 );
									let nodeConst189 = ( nodeConst186 > 31.5 );

									if ( nodeConst189 ) {

										nodeVar155 = 32.0;

									} else {

										nodeVar155 = 0.0;

									}

									let nodeConst190 = max( ( ( nodeConst186 - nodeVar155 ) / 6.0 ), 1.0 );
									let nodeConst191 = ( nodeConst190 * 3.4 );
									let nodeConst192 = max( floor( ( ( nodeConst191 / 2.7 ) + 0.5 ) ), 1.0 );
									let nodeConst193 = ( clamp( nodeConst188, 0.0, 0.9999 ) * nodeConst192 );
									let nodeConst194 = ( nodeConst191 / nodeConst192 );
									let nodeConst195 = ( fract( nodeConst193 ) * nodeConst194 );
									let nodeConst202 = ( ( ( nodeConst195 - ( nodeConst194 * 0.5 ) ) / 0.5 ) + 1.0 );
									let nodeConst196 = ( ( ( nodeConst80.w - ( nodeConst186 * 4.0 ) ) - 1.0 ) * 0.5 );
									let nodeConst197 = ( nodeConst196 * 3.4 );
									let nodeConst204 = ( ( ( nodeConst197 - 1.55 ) / 0.5 ) + 0.5 );
									nodeVar154 = ( ( ( ( step( 0.0, nodeConst202 ) * step( nodeConst202, 1.999 ) ) * step( abs( ( fract( nodeConst202 ) - 0.5 ) ), 0.44 ) ) * step( 0.0, nodeConst204 ) ) * step( nodeConst204, 1.0 ) );

								} else {

									let nodeConst189 = ( nodeConst186 > 31.5 );

									if ( nodeConst189 ) {

										let nodeConst188 = ( ( ( nodeConst80.z - ( nodeConst187 * 4.0 ) ) - 1.0 ) * 0.5 );

										if ( nodeConst189 ) {

											nodeVar157 = 32.0;

										} else {

											nodeVar157 = 0.0;

										}

										let nodeConst190 = max( ( ( nodeConst186 - nodeVar157 ) / 6.0 ), 1.0 );

										if ( ( nodeConst190 < 1.45 ) ) {

											nodeVar158 = 1.0;

										} else {


											if ( ( nodeConst190 < 2.4 ) ) {

												nodeVar159 = 2.0;

											} else {

												nodeVar159 = 4.0;

											}

											nodeVar158 = nodeVar159;

										}

										let nodeConst207 = ( nodeConst190 / nodeVar158 );
										let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
										nodeVar156 = ( ( ( nodeConst188 - 0.5 ) / nodeConst208 ) + 0.5 );

									} else {


										if ( nodeConst189 ) {

											let nodeConst196 = ( ( ( nodeConst80.w - ( nodeConst186 * 4.0 ) ) - 1.0 ) * 0.5 );
											nodeVar160 = ( 1.0 - nodeConst196 );

										} else {

											let nodeConst188 = ( ( ( nodeConst80.z - ( nodeConst187 * 4.0 ) ) - 1.0 ) * 0.5 );
											nodeVar160 = nodeConst188;

										}


										if ( nodeConst189 ) {

											nodeVar162 = 32.0;

										} else {

											nodeVar162 = 0.0;

										}

										let nodeConst190 = max( ( ( nodeConst186 - nodeVar162 ) / 6.0 ), 1.0 );

										if ( ( nodeConst190 < 1.45 ) ) {

											nodeVar161 = 1.0;

										} else {


											if ( ( nodeConst190 < 2.4 ) ) {

												nodeVar163 = 2.0;

											} else {

												nodeVar163 = 4.0;

											}

											nodeVar161 = nodeVar163;

										}

										let nodeConst205 = ( clamp( nodeVar160, 0.0, 0.999 ) * nodeVar161 );
										let nodeConst207 = ( nodeConst190 / nodeVar161 );
										let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
										let nodeConst209 = ( ( ( ( fract( nodeConst205 ) - 0.5 ) * nodeConst207 ) / nodeConst208 ) + 0.5 );
										nodeVar156 = nodeConst209;

									}


									if ( nodeConst189 ) {


										if ( nodeConst189 ) {

											let nodeConst196 = ( ( ( nodeConst80.w - ( nodeConst186 * 4.0 ) ) - 1.0 ) * 0.5 );
											nodeVar165 = ( 1.0 - nodeConst196 );

										} else {

											let nodeConst188 = ( ( ( nodeConst80.z - ( nodeConst187 * 4.0 ) ) - 1.0 ) * 0.5 );
											nodeVar165 = nodeConst188;

										}


										if ( nodeConst189 ) {

											nodeVar167 = 32.0;

										} else {

											nodeVar167 = 0.0;

										}

										let nodeConst190 = max( ( ( nodeConst186 - nodeVar167 ) / 6.0 ), 1.0 );

										if ( ( nodeConst190 < 1.45 ) ) {

											nodeVar166 = 1.0;

										} else {


											if ( ( nodeConst190 < 2.4 ) ) {

												nodeVar168 = 2.0;

											} else {

												nodeVar168 = 4.0;

											}

											nodeVar166 = nodeVar168;

										}

										let nodeConst205 = ( clamp( nodeVar165, 0.0, 0.999 ) * nodeVar166 );
										let nodeConst207 = ( nodeConst190 / nodeVar166 );
										let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
										let nodeConst209 = ( ( ( ( fract( nodeConst205 ) - 0.5 ) * nodeConst207 ) / nodeConst208 ) + 0.5 );
										nodeVar164 = ( 1.0 - nodeConst209 );

									} else {

										let nodeConst196 = ( ( ( nodeConst80.w - ( nodeConst186 * 4.0 ) ) - 1.0 ) * 0.5 );

										if ( nodeConst189 ) {

											nodeVar169 = 32.0;

										} else {

											nodeVar169 = 0.0;

										}

										let nodeConst190 = max( ( ( nodeConst186 - nodeVar169 ) / 6.0 ), 1.0 );

										if ( ( nodeConst190 < 1.45 ) ) {

											nodeVar170 = 1.0;

										} else {


											if ( ( nodeConst190 < 2.4 ) ) {

												nodeVar171 = 2.0;

											} else {

												nodeVar171 = 4.0;

											}

											nodeVar170 = nodeVar171;

										}

										let nodeConst207 = ( nodeConst190 / nodeVar170 );
										let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
										nodeVar164 = ( ( ( nodeConst196 - 0.5 ) / nodeConst208 ) + 0.5 );

									}

									nodeVar154 = ( ( ( ( step( 0.0, nodeVar156 ) * step( nodeVar156, 1.0 ) ) * step( 0.0, nodeVar164 ) ) * step( nodeVar164, 1.0 ) ) * step( 0.5, nodeConst186 ) );

								}

								let nodeConst210 = ( nodeVar113.x * nodeVar154 );
								nodeVar142 = mix( vec3<f32>( 0.022, 0.022, 0.026 ), ( ( nodeVar143 * vec3<f32>( 0.3 ) ) + vec3<f32>( 0.06 ) ), nodeConst210 );

							} else {

								let nodeConst249 = step( 0.8, nodeConst246 );

								if ( ( nodeConst249 > 0.5 ) ) {


									if ( nodeConst185 ) {

										let nodeConst188 = ( ( ( nodeConst80.z - ( nodeConst187 * 4.0 ) ) - 1.0 ) * 0.5 );
										let nodeConst189 = ( nodeConst186 > 31.5 );

										if ( nodeConst189 ) {

											nodeVar174 = 32.0;

										} else {

											nodeVar174 = 0.0;

										}

										let nodeConst190 = max( ( ( nodeConst186 - nodeVar174 ) / 6.0 ), 1.0 );
										let nodeConst191 = ( nodeConst190 * 3.4 );
										let nodeConst192 = max( floor( ( ( nodeConst191 / 2.7 ) + 0.5 ) ), 1.0 );
										let nodeConst193 = ( clamp( nodeConst188, 0.0, 0.9999 ) * nodeConst192 );
										let nodeConst198 = ( ( ( nodeConst187 * 11.0 ) + ( floor( nodeConst193 ) * 3.0 ) ) + tsl_mod_float( nodeConst187, 7.0 ) );
										let nodeConst194 = ( nodeConst191 / nodeConst192 );
										let nodeConst195 = ( fract( nodeConst193 ) * nodeConst194 );
										let nodeConst202 = ( ( ( nodeConst195 - ( nodeConst194 * 0.5 ) ) / 0.5 ) + 1.0 );
										let nodeConst203 = floor( ( fn5( u32( ( ( ( nodeConst198 * 5.0 ) + ( floor( nodeConst202 ) * 3.0 ) ) + 200.0 ) ) ) * 7.99 ) );
										let nodeConst196 = ( ( ( nodeConst80.w - ( nodeConst186 * 4.0 ) ) - 1.0 ) * 0.5 );
										let nodeConst197 = ( nodeConst196 * 3.4 );
										let nodeConst204 = ( ( ( nodeConst197 - 1.55 ) / 0.5 ) + 0.5 );
										nodeVar173 = vec2<f32>( ( ( tsl_mod_float( nodeConst203, 4.0 ) + fract( nodeConst202 ) ) / 4.0 ), ( 1.0 - ( ( ( floor( ( nodeConst203 / 4.0 ) ) + 8.0 ) + ( 1.0 - nodeConst204 ) ) / 10.0 ) ) );

									} else {

										let nodeConst189 = ( nodeConst186 > 31.5 );

										if ( nodeConst189 ) {

											nodeVar176 = 32.0;

										} else {

											nodeVar176 = 0.0;

										}

										let nodeConst190 = max( ( ( nodeConst186 - nodeVar176 ) / 6.0 ), 1.0 );

										if ( ( nodeConst190 < 1.45 ) ) {

											nodeVar175 = 1.0;

										} else {


											if ( ( nodeConst190 < 2.4 ) ) {

												nodeVar177 = 2.0;

											} else {

												nodeVar177 = 4.0;

											}

											nodeVar175 = nodeVar177;

										}


										if ( nodeConst189 ) {

											let nodeConst196 = ( ( ( nodeConst80.w - ( nodeConst186 * 4.0 ) ) - 1.0 ) * 0.5 );
											nodeVar178 = ( 1.0 - nodeConst196 );

										} else {

											let nodeConst188 = ( ( ( nodeConst80.z - ( nodeConst187 * 4.0 ) ) - 1.0 ) * 0.5 );
											nodeVar178 = nodeConst188;

										}

										let nodeConst205 = ( clamp( nodeVar178, 0.0, 0.999 ) * nodeVar175 );
										let nodeConst206 = floor( nodeConst205 );

										if ( nodeConst189 ) {

											let nodeConst188 = ( ( ( nodeConst80.z - ( nodeConst187 * 4.0 ) ) - 1.0 ) * 0.5 );
											let nodeConst207 = ( nodeConst190 / nodeVar175 );
											let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
											nodeVar179 = ( ( ( nodeConst188 - 0.5 ) / nodeConst208 ) + 0.5 );

										} else {

											let nodeConst207 = ( nodeConst190 / nodeVar175 );
											let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
											let nodeConst209 = ( ( ( ( fract( nodeConst205 ) - 0.5 ) * nodeConst207 ) / nodeConst208 ) + 0.5 );
											nodeVar179 = nodeConst209;

										}


										if ( nodeConst189 ) {

											let nodeConst207 = ( nodeConst190 / nodeVar175 );
											let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
											let nodeConst209 = ( ( ( ( fract( nodeConst205 ) - 0.5 ) * nodeConst207 ) / nodeConst208 ) + 0.5 );
											nodeVar180 = ( 1.0 - nodeConst209 );

										} else {

											let nodeConst196 = ( ( ( nodeConst80.w - ( nodeConst186 * 4.0 ) ) - 1.0 ) * 0.5 );
											let nodeConst207 = ( nodeConst190 / nodeVar175 );
											let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
											nodeVar180 = ( ( ( nodeConst196 - 0.5 ) / nodeConst208 ) + 0.5 );

										}

										nodeVar173 = vec2<f32>( ( ( ( ( 4.0 - nodeVar175 ) + nodeConst206 ) + nodeVar179 ) / 4.0 ), ( 1.0 - ( ( tsl_mod_float( nodeConst187, 8.0 ) + ( 1.0 - nodeVar180 ) ) / 10.0 ) ) );

									}

									nodeVar113 = textureSample( nodeUniform6, nodeUniform6_sampler, nodeVar173 );

									if ( nodeConst185 ) {

										let nodeConst188 = ( ( ( nodeConst80.z - ( nodeConst187 * 4.0 ) ) - 1.0 ) * 0.5 );
										let nodeConst189 = ( nodeConst186 > 31.5 );

										if ( nodeConst189 ) {

											nodeVar182 = 32.0;

										} else {

											nodeVar182 = 0.0;

										}

										let nodeConst190 = max( ( ( nodeConst186 - nodeVar182 ) / 6.0 ), 1.0 );
										let nodeConst191 = ( nodeConst190 * 3.4 );
										let nodeConst192 = max( floor( ( ( nodeConst191 / 2.7 ) + 0.5 ) ), 1.0 );
										let nodeConst193 = ( clamp( nodeConst188, 0.0, 0.9999 ) * nodeConst192 );
										let nodeConst194 = ( nodeConst191 / nodeConst192 );
										let nodeConst195 = ( fract( nodeConst193 ) * nodeConst194 );
										let nodeConst202 = ( ( ( nodeConst195 - ( nodeConst194 * 0.5 ) ) / 0.5 ) + 1.0 );
										let nodeConst196 = ( ( ( nodeConst80.w - ( nodeConst186 * 4.0 ) ) - 1.0 ) * 0.5 );
										let nodeConst197 = ( nodeConst196 * 3.4 );
										let nodeConst204 = ( ( ( nodeConst197 - 1.55 ) / 0.5 ) + 0.5 );
										nodeVar181 = ( ( ( ( step( 0.0, nodeConst202 ) * step( nodeConst202, 1.999 ) ) * step( abs( ( fract( nodeConst202 ) - 0.5 ) ), 0.44 ) ) * step( 0.0, nodeConst204 ) ) * step( nodeConst204, 1.0 ) );

									} else {

										let nodeConst189 = ( nodeConst186 > 31.5 );

										if ( nodeConst189 ) {

											let nodeConst188 = ( ( ( nodeConst80.z - ( nodeConst187 * 4.0 ) ) - 1.0 ) * 0.5 );

											if ( nodeConst189 ) {

												nodeVar184 = 32.0;

											} else {

												nodeVar184 = 0.0;

											}

											let nodeConst190 = max( ( ( nodeConst186 - nodeVar184 ) / 6.0 ), 1.0 );

											if ( ( nodeConst190 < 1.45 ) ) {

												nodeVar185 = 1.0;

											} else {


												if ( ( nodeConst190 < 2.4 ) ) {

													nodeVar186 = 2.0;

												} else {

													nodeVar186 = 4.0;

												}

												nodeVar185 = nodeVar186;

											}

											let nodeConst207 = ( nodeConst190 / nodeVar185 );
											let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
											nodeVar183 = ( ( ( nodeConst188 - 0.5 ) / nodeConst208 ) + 0.5 );

										} else {


											if ( nodeConst189 ) {

												let nodeConst196 = ( ( ( nodeConst80.w - ( nodeConst186 * 4.0 ) ) - 1.0 ) * 0.5 );
												nodeVar187 = ( 1.0 - nodeConst196 );

											} else {

												let nodeConst188 = ( ( ( nodeConst80.z - ( nodeConst187 * 4.0 ) ) - 1.0 ) * 0.5 );
												nodeVar187 = nodeConst188;

											}


											if ( nodeConst189 ) {

												nodeVar189 = 32.0;

											} else {

												nodeVar189 = 0.0;

											}

											let nodeConst190 = max( ( ( nodeConst186 - nodeVar189 ) / 6.0 ), 1.0 );

											if ( ( nodeConst190 < 1.45 ) ) {

												nodeVar188 = 1.0;

											} else {


												if ( ( nodeConst190 < 2.4 ) ) {

													nodeVar190 = 2.0;

												} else {

													nodeVar190 = 4.0;

												}

												nodeVar188 = nodeVar190;

											}

											let nodeConst205 = ( clamp( nodeVar187, 0.0, 0.999 ) * nodeVar188 );
											let nodeConst207 = ( nodeConst190 / nodeVar188 );
											let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
											let nodeConst209 = ( ( ( ( fract( nodeConst205 ) - 0.5 ) * nodeConst207 ) / nodeConst208 ) + 0.5 );
											nodeVar183 = nodeConst209;

										}


										if ( nodeConst189 ) {


											if ( nodeConst189 ) {

												let nodeConst196 = ( ( ( nodeConst80.w - ( nodeConst186 * 4.0 ) ) - 1.0 ) * 0.5 );
												nodeVar192 = ( 1.0 - nodeConst196 );

											} else {

												let nodeConst188 = ( ( ( nodeConst80.z - ( nodeConst187 * 4.0 ) ) - 1.0 ) * 0.5 );
												nodeVar192 = nodeConst188;

											}


											if ( nodeConst189 ) {

												nodeVar194 = 32.0;

											} else {

												nodeVar194 = 0.0;

											}

											let nodeConst190 = max( ( ( nodeConst186 - nodeVar194 ) / 6.0 ), 1.0 );

											if ( ( nodeConst190 < 1.45 ) ) {

												nodeVar193 = 1.0;

											} else {


												if ( ( nodeConst190 < 2.4 ) ) {

													nodeVar195 = 2.0;

												} else {

													nodeVar195 = 4.0;

												}

												nodeVar193 = nodeVar195;

											}

											let nodeConst205 = ( clamp( nodeVar192, 0.0, 0.999 ) * nodeVar193 );
											let nodeConst207 = ( nodeConst190 / nodeVar193 );
											let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
											let nodeConst209 = ( ( ( ( fract( nodeConst205 ) - 0.5 ) * nodeConst207 ) / nodeConst208 ) + 0.5 );
											nodeVar191 = ( 1.0 - nodeConst209 );

										} else {

											let nodeConst196 = ( ( ( nodeConst80.w - ( nodeConst186 * 4.0 ) ) - 1.0 ) * 0.5 );

											if ( nodeConst189 ) {

												nodeVar196 = 32.0;

											} else {

												nodeVar196 = 0.0;

											}

											let nodeConst190 = max( ( ( nodeConst186 - nodeVar196 ) / 6.0 ), 1.0 );

											if ( ( nodeConst190 < 1.45 ) ) {

												nodeVar197 = 1.0;

											} else {


												if ( ( nodeConst190 < 2.4 ) ) {

													nodeVar198 = 2.0;

												} else {

													nodeVar198 = 4.0;

												}

												nodeVar197 = nodeVar198;

											}

											let nodeConst207 = ( nodeConst190 / nodeVar197 );
											let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
											nodeVar191 = ( ( ( nodeConst196 - 0.5 ) / nodeConst208 ) + 0.5 );

										}

										nodeVar181 = ( ( ( ( step( 0.0, nodeVar183 ) * step( nodeVar183, 1.0 ) ) * step( 0.0, nodeVar191 ) ) * step( nodeVar191, 1.0 ) ) * step( 0.5, nodeConst186 ) );

									}

									let nodeConst210 = ( nodeVar113.x * nodeVar181 );
									nodeVar172 = mix( vec3<f32>( 0.42, 0.36, 0.25 ), vec3<f32>( 0.16, 0.02, 0.012 ), nodeConst210 );

								} else {

									let nodeConst248 = fn5( u32( ( ( ( nodeConst187 * 3.0 ) + ( nodeConst186 * 7.0 ) ) + 40.0 ) ) );

									if ( nodeConst185 ) {

										let nodeConst188 = ( ( ( nodeConst80.z - ( nodeConst187 * 4.0 ) ) - 1.0 ) * 0.5 );
										let nodeConst189 = ( nodeConst186 > 31.5 );

										if ( nodeConst189 ) {

											nodeVar200 = 32.0;

										} else {

											nodeVar200 = 0.0;

										}

										let nodeConst190 = max( ( ( nodeConst186 - nodeVar200 ) / 6.0 ), 1.0 );
										let nodeConst191 = ( nodeConst190 * 3.4 );
										let nodeConst192 = max( floor( ( ( nodeConst191 / 2.7 ) + 0.5 ) ), 1.0 );
										let nodeConst193 = ( clamp( nodeConst188, 0.0, 0.9999 ) * nodeConst192 );
										let nodeConst198 = ( ( ( nodeConst187 * 11.0 ) + ( floor( nodeConst193 ) * 3.0 ) ) + tsl_mod_float( nodeConst187, 7.0 ) );
										let nodeConst194 = ( nodeConst191 / nodeConst192 );
										let nodeConst195 = ( fract( nodeConst193 ) * nodeConst194 );
										let nodeConst202 = ( ( ( nodeConst195 - ( nodeConst194 * 0.5 ) ) / 0.5 ) + 1.0 );
										let nodeConst203 = floor( ( fn5( u32( ( ( ( nodeConst198 * 5.0 ) + ( floor( nodeConst202 ) * 3.0 ) ) + 200.0 ) ) ) * 7.99 ) );
										let nodeConst196 = ( ( ( nodeConst80.w - ( nodeConst186 * 4.0 ) ) - 1.0 ) * 0.5 );
										let nodeConst197 = ( nodeConst196 * 3.4 );
										let nodeConst204 = ( ( ( nodeConst197 - 1.55 ) / 0.5 ) + 0.5 );
										nodeVar199 = vec2<f32>( ( ( tsl_mod_float( nodeConst203, 4.0 ) + fract( nodeConst202 ) ) / 4.0 ), ( 1.0 - ( ( ( floor( ( nodeConst203 / 4.0 ) ) + 8.0 ) + ( 1.0 - nodeConst204 ) ) / 10.0 ) ) );

									} else {

										let nodeConst189 = ( nodeConst186 > 31.5 );

										if ( nodeConst189 ) {

											nodeVar202 = 32.0;

										} else {

											nodeVar202 = 0.0;

										}

										let nodeConst190 = max( ( ( nodeConst186 - nodeVar202 ) / 6.0 ), 1.0 );

										if ( ( nodeConst190 < 1.45 ) ) {

											nodeVar201 = 1.0;

										} else {


											if ( ( nodeConst190 < 2.4 ) ) {

												nodeVar203 = 2.0;

											} else {

												nodeVar203 = 4.0;

											}

											nodeVar201 = nodeVar203;

										}


										if ( nodeConst189 ) {

											let nodeConst196 = ( ( ( nodeConst80.w - ( nodeConst186 * 4.0 ) ) - 1.0 ) * 0.5 );
											nodeVar204 = ( 1.0 - nodeConst196 );

										} else {

											let nodeConst188 = ( ( ( nodeConst80.z - ( nodeConst187 * 4.0 ) ) - 1.0 ) * 0.5 );
											nodeVar204 = nodeConst188;

										}

										let nodeConst205 = ( clamp( nodeVar204, 0.0, 0.999 ) * nodeVar201 );
										let nodeConst206 = floor( nodeConst205 );

										if ( nodeConst189 ) {

											let nodeConst188 = ( ( ( nodeConst80.z - ( nodeConst187 * 4.0 ) ) - 1.0 ) * 0.5 );
											let nodeConst207 = ( nodeConst190 / nodeVar201 );
											let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
											nodeVar205 = ( ( ( nodeConst188 - 0.5 ) / nodeConst208 ) + 0.5 );

										} else {

											let nodeConst207 = ( nodeConst190 / nodeVar201 );
											let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
											let nodeConst209 = ( ( ( ( fract( nodeConst205 ) - 0.5 ) * nodeConst207 ) / nodeConst208 ) + 0.5 );
											nodeVar205 = nodeConst209;

										}


										if ( nodeConst189 ) {

											let nodeConst207 = ( nodeConst190 / nodeVar201 );
											let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
											let nodeConst209 = ( ( ( ( fract( nodeConst205 ) - 0.5 ) * nodeConst207 ) / nodeConst208 ) + 0.5 );
											nodeVar206 = ( 1.0 - nodeConst209 );

										} else {

											let nodeConst196 = ( ( ( nodeConst80.w - ( nodeConst186 * 4.0 ) ) - 1.0 ) * 0.5 );
											let nodeConst207 = ( nodeConst190 / nodeVar201 );
											let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
											nodeVar206 = ( ( ( nodeConst196 - 0.5 ) / nodeConst208 ) + 0.5 );

										}

										nodeVar199 = vec2<f32>( ( ( ( ( 4.0 - nodeVar201 ) + nodeConst206 ) + nodeVar205 ) / 4.0 ), ( 1.0 - ( ( tsl_mod_float( nodeConst187, 8.0 ) + ( 1.0 - nodeVar206 ) ) / 10.0 ) ) );

									}

									nodeVar113 = textureSample( nodeUniform6, nodeUniform6_sampler, nodeVar199 );

									if ( nodeConst185 ) {

										let nodeConst188 = ( ( ( nodeConst80.z - ( nodeConst187 * 4.0 ) ) - 1.0 ) * 0.5 );
										let nodeConst189 = ( nodeConst186 > 31.5 );

										if ( nodeConst189 ) {

											nodeVar208 = 32.0;

										} else {

											nodeVar208 = 0.0;

										}

										let nodeConst190 = max( ( ( nodeConst186 - nodeVar208 ) / 6.0 ), 1.0 );
										let nodeConst191 = ( nodeConst190 * 3.4 );
										let nodeConst192 = max( floor( ( ( nodeConst191 / 2.7 ) + 0.5 ) ), 1.0 );
										let nodeConst193 = ( clamp( nodeConst188, 0.0, 0.9999 ) * nodeConst192 );
										let nodeConst194 = ( nodeConst191 / nodeConst192 );
										let nodeConst195 = ( fract( nodeConst193 ) * nodeConst194 );
										let nodeConst202 = ( ( ( nodeConst195 - ( nodeConst194 * 0.5 ) ) / 0.5 ) + 1.0 );
										let nodeConst196 = ( ( ( nodeConst80.w - ( nodeConst186 * 4.0 ) ) - 1.0 ) * 0.5 );
										let nodeConst197 = ( nodeConst196 * 3.4 );
										let nodeConst204 = ( ( ( nodeConst197 - 1.55 ) / 0.5 ) + 0.5 );
										nodeVar207 = ( ( ( ( step( 0.0, nodeConst202 ) * step( nodeConst202, 1.999 ) ) * step( abs( ( fract( nodeConst202 ) - 0.5 ) ), 0.44 ) ) * step( 0.0, nodeConst204 ) ) * step( nodeConst204, 1.0 ) );

									} else {

										let nodeConst189 = ( nodeConst186 > 31.5 );

										if ( nodeConst189 ) {

											let nodeConst188 = ( ( ( nodeConst80.z - ( nodeConst187 * 4.0 ) ) - 1.0 ) * 0.5 );

											if ( nodeConst189 ) {

												nodeVar210 = 32.0;

											} else {

												nodeVar210 = 0.0;

											}

											let nodeConst190 = max( ( ( nodeConst186 - nodeVar210 ) / 6.0 ), 1.0 );

											if ( ( nodeConst190 < 1.45 ) ) {

												nodeVar211 = 1.0;

											} else {


												if ( ( nodeConst190 < 2.4 ) ) {

													nodeVar212 = 2.0;

												} else {

													nodeVar212 = 4.0;

												}

												nodeVar211 = nodeVar212;

											}

											let nodeConst207 = ( nodeConst190 / nodeVar211 );
											let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
											nodeVar209 = ( ( ( nodeConst188 - 0.5 ) / nodeConst208 ) + 0.5 );

										} else {


											if ( nodeConst189 ) {

												let nodeConst196 = ( ( ( nodeConst80.w - ( nodeConst186 * 4.0 ) ) - 1.0 ) * 0.5 );
												nodeVar213 = ( 1.0 - nodeConst196 );

											} else {

												let nodeConst188 = ( ( ( nodeConst80.z - ( nodeConst187 * 4.0 ) ) - 1.0 ) * 0.5 );
												nodeVar213 = nodeConst188;

											}


											if ( nodeConst189 ) {

												nodeVar215 = 32.0;

											} else {

												nodeVar215 = 0.0;

											}

											let nodeConst190 = max( ( ( nodeConst186 - nodeVar215 ) / 6.0 ), 1.0 );

											if ( ( nodeConst190 < 1.45 ) ) {

												nodeVar214 = 1.0;

											} else {


												if ( ( nodeConst190 < 2.4 ) ) {

													nodeVar216 = 2.0;

												} else {

													nodeVar216 = 4.0;

												}

												nodeVar214 = nodeVar216;

											}

											let nodeConst205 = ( clamp( nodeVar213, 0.0, 0.999 ) * nodeVar214 );
											let nodeConst207 = ( nodeConst190 / nodeVar214 );
											let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
											let nodeConst209 = ( ( ( ( fract( nodeConst205 ) - 0.5 ) * nodeConst207 ) / nodeConst208 ) + 0.5 );
											nodeVar209 = nodeConst209;

										}


										if ( nodeConst189 ) {


											if ( nodeConst189 ) {

												let nodeConst196 = ( ( ( nodeConst80.w - ( nodeConst186 * 4.0 ) ) - 1.0 ) * 0.5 );
												nodeVar218 = ( 1.0 - nodeConst196 );

											} else {

												let nodeConst188 = ( ( ( nodeConst80.z - ( nodeConst187 * 4.0 ) ) - 1.0 ) * 0.5 );
												nodeVar218 = nodeConst188;

											}


											if ( nodeConst189 ) {

												nodeVar220 = 32.0;

											} else {

												nodeVar220 = 0.0;

											}

											let nodeConst190 = max( ( ( nodeConst186 - nodeVar220 ) / 6.0 ), 1.0 );

											if ( ( nodeConst190 < 1.45 ) ) {

												nodeVar219 = 1.0;

											} else {


												if ( ( nodeConst190 < 2.4 ) ) {

													nodeVar221 = 2.0;

												} else {

													nodeVar221 = 4.0;

												}

												nodeVar219 = nodeVar221;

											}

											let nodeConst205 = ( clamp( nodeVar218, 0.0, 0.999 ) * nodeVar219 );
											let nodeConst207 = ( nodeConst190 / nodeVar219 );
											let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
											let nodeConst209 = ( ( ( ( fract( nodeConst205 ) - 0.5 ) * nodeConst207 ) / nodeConst208 ) + 0.5 );
											nodeVar217 = ( 1.0 - nodeConst209 );

										} else {

											let nodeConst196 = ( ( ( nodeConst80.w - ( nodeConst186 * 4.0 ) ) - 1.0 ) * 0.5 );

											if ( nodeConst189 ) {

												nodeVar222 = 32.0;

											} else {

												nodeVar222 = 0.0;

											}

											let nodeConst190 = max( ( ( nodeConst186 - nodeVar222 ) / 6.0 ), 1.0 );

											if ( ( nodeConst190 < 1.45 ) ) {

												nodeVar223 = 1.0;

											} else {


												if ( ( nodeConst190 < 2.4 ) ) {

													nodeVar224 = 2.0;

												} else {

													nodeVar224 = 4.0;

												}

												nodeVar223 = nodeVar224;

											}

											let nodeConst207 = ( nodeConst190 / nodeVar223 );
											let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
											nodeVar217 = ( ( ( nodeConst196 - 0.5 ) / nodeConst208 ) + 0.5 );

										}

										nodeVar207 = ( ( ( ( step( 0.0, nodeVar209 ) * step( nodeVar209, 1.0 ) ) * step( 0.0, nodeVar217 ) ) * step( nodeVar217, 1.0 ) ) * step( 0.5, nodeConst186 ) );

									}

									let nodeConst210 = ( nodeVar113.x * nodeVar207 );
									nodeVar172 = mix( mix( ( mix( nodeUniform5.value[ i32( floor( ( nodeConst80.y + 0.5 ) ) ) ].xyz, vec3<f32>( dot( nodeUniform5.value[ i32( floor( ( nodeConst80.y + 0.5 ) ) ) ].xyz, vec3<f32>( 0.2126, 0.7152, 0.0722 ) ) ), 0.55 ) * vec3<f32>( 0.22 ) ), vec3<f32>( 0.055, 0.035, 0.025 ), fn5( u32( ( nodeConst187 + 300.0 ) ) ) ), mix( vec3<f32>( 0.5, 0.42, 0.28 ), vec3<f32>( 0.42, 0.2, 0.07 ), step( 0.5, nodeConst248 ) ), nodeConst210 );

								}

								nodeVar142 = nodeVar172;

							}

							let nodeConst188 = ( ( ( nodeConst80.z - ( nodeConst187 * 4.0 ) ) - 1.0 ) * 0.5 );
							let nodeConst196 = ( ( ( nodeConst80.w - ( nodeConst186 * 4.0 ) ) - 1.0 ) * 0.5 );
							let nodeConst250 = ( min( max( ( ( max( abs( ( nodeConst188 - 0.5 ) ), abs( ( nodeConst196 - 0.5 ) ) ) - 0.46 ) * 25.0 ), 0.0 ), 1.0 ) * step( 0.5, nodeConst186 ) );
							nodeVar141 = mix( nodeVar142, vec3<f32>( 0.05, 0.045, 0.04 ), ( nodeConst250 * 0.8 ) );

						} else {

							normalWorldGeometry = normalize( v_normalWorldGeometry );
							let nodeConst5 = abs( normalWorldGeometry );
							let nodeConst6 = ( nodeConst5.y > 0.6 );

							if ( ( ( nodeConst3 == 27.0 ) && ( ! nodeConst6 ) ) ) {

								let nodeConst80 = ( nodeVarying9 * vec4<f32>( 255.0 ) );

								if ( ( nodeConst5.x > nodeConst5.z ) ) {

									nodeVar226 = v_positionWorld.z;

								} else {

									nodeVar226 = v_positionWorld.x;

								}

								let nodeConst251 = ( nodeVar226 / 1.5 );
								let nodeConst252 = fwidth( nodeConst251 );
								nodeVar225 = ( nodeUniform5.value[ i32( floor( ( nodeConst80.y + 0.5 ) ) ) ].xyz * vec3<f32>( ( 1.0 - ( ( ( 1.0 - smoothstep( ( 0.08 * 0.5 ), ( nodeConst252 + 0.04 ), abs( ( fract( ( nodeConst251 - 0.5 ) ) - 0.5 ) ) ) ) * ( 1.0 - smoothstep( 0.12, 0.5, nodeConst252 ) ) ) * 0.45 ) ) ) );

							} else {


								if ( ( ( nodeConst3 == 29.0 ) && nodeConst6 ) ) {

									let nodeConst80 = ( nodeVarying9 * vec4<f32>( 255.0 ) );
									nodeVar227 = ( nodeUniform5.value[ i32( floor( ( nodeConst80.y + 0.5 ) ) ) ].xyz * vec3<f32>( 0.16 ) );

								} else {


									if ( ( ( nodeConst3 == 25.0 ) && ( ! nodeConst6 ) ) ) {

										let nodeConst80 = ( nodeVarying9 * vec4<f32>( 255.0 ) );
										let nodeConst253 = smoothstep( 40.0, 220.0, length( ( v_positionWorld - render.cameraPosition ) ) );

										if ( ( nodeConst5.x > nodeConst5.z ) ) {

											nodeVar229 = v_positionWorld.z;

										} else {

											nodeVar229 = v_positionWorld.x;

										}

										let nodeConst81 = floor( ( nodeConst80.w + 0.5 ) );
										let nodeConst254 = ( nodeVar229 / 1.6 );
										let nodeConst255 = fwidth( nodeConst254 );
										let nodeConst256 = ( step( 0.1, fract( ( v_positionWorld.y / 3.8 ) ) ) * ( 1.0 - ( ( 1.0 - smoothstep( ( 0.08 * 0.5 ), ( nodeConst255 + 0.04 ), abs( ( fract( ( nodeConst254 - 0.5 ) ) - 0.5 ) ) ) ) * ( 1.0 - smoothstep( 0.12, 0.5, nodeConst255 ) ) ) ) );
										nodeVar228 = mix( ( nodeUniform5.value[ i32( floor( ( nodeConst80.y + 0.5 ) ) ) ].xyz * vec3<f32>( ( 1.0 - ( nodeConst253 * 0.55 ) ) ) ), mix( vec3<f32>( 0.026, 0.034, 0.044 ), vec3<f32>( 0.13, 0.125, 0.16 ), ( smoothstep( 0.35, 1.0, fract( ( v_positionWorld.y / 3.8 ) ) ) * ( ( fn5( u32( ( ( ( floor( ( nodeVar229 / 1.6 ) ) + ( floor( ( v_positionWorld.y / 3.8 ) ) * 131.0 ) ) + ( nodeConst81 * 17.0 ) ) + 500.0 ) ) ) * 0.8 ) + 0.2 ) ) ), ( mix( nodeConst256, 0.95, ( nodeConst253 * 0.6 ) ) * 0.88 ) );

									} else {


										if ( ( ( nodeConst3 == 19.0 ) && ( normalWorldGeometry.y > 0.6 ) ) ) {

											let nodeConst80 = ( nodeVarying9 * vec4<f32>( 255.0 ) );
											let nodeConst257 = floor( ( v_positionWorld.xz.x / 0.92 ) );
											let nodeConst258 = ( ( v_positionWorld.xz.y / 2.6 ) + ( fn5( u32( ( nodeConst257 + 5100.0 ) ) ) * 0.7 ) );
											let nodeConst259 = fn5( u32( ( ( ( floor( nodeConst258 ) * 29.0 ) + ( nodeConst257 * 131.0 ) ) + 6400.0 ) ) );
											let nodeConst260 = fract( ( nodeConst259 * 57.0 ) );
											let nodeConst261 = ( fwidth( v_positionWorld.xz.x ) + fwidth( v_positionWorld.xz.y ) );
											let nodeConst262 = smoothstep( 0.7, 0.15, nodeConst261 );

											if ( nodeConst6 ) {

												nodeVar231 = v_positionWorld.xz;

											} else {


												if ( ( nodeConst5.x > nodeConst5.z ) ) {

													nodeVar232 = v_positionWorld.z;

												} else {

													nodeVar232 = v_positionWorld.x;

												}

												nodeVar231 = vec2<f32>( nodeVar232, v_positionWorld.y );

											}

											let nodeConst7 = vec2<f32>( ( ( nodeVar231.x * 0.81 ) - ( nodeVar231.y * 0.59 ) ), ( ( nodeVar231.x * 0.59 ) + ( nodeVar231.y * 0.81 ) ) );
											nodeVar8 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 0.37 ) ) + vec2<f32>( 0.53, 0.29 ) ) );
											nodeVar3 = textureSample( nodeUniform0, nodeUniform0_sampler, ( nodeConst7 * vec2<f32>( 0.021 ) ) );
											nodeVar4 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 0.13 ) ) + vec2<f32>( 0.31, 0.17 ) ) );
											let nodeConst9 = smoothstep( 45.0, 6.0, length( ( v_positionWorld - render.cameraPosition ) ) );
											nodeVar9 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 1.9 ) ) + vec2<f32>( 0.17, 0.71 ) ) );
											let nodeConst10 = smoothstep( 18.0, 4.0, length( ( v_positionWorld - render.cameraPosition ) ) );
											let nodeConst11 = smoothstep( 0.4, 0.68, ( ( ( nodeVar3.x * 0.6 ) + ( nodeVar4.x * 0.4 ) ) + ( ( ( ( nodeVar8.y - 0.5 ) * nodeConst9 ) + ( ( nodeVar9.x - 0.5 ) * nodeConst10 ) ) * 0.2 ) ) );
											let nodeConst263 = ( fract( nodeConst258 ) * 2.6 );
											nodeVar230 = mix( ( mix( ( mix( nodeUniform5.value[ i32( floor( ( nodeConst80.y + 0.5 ) ) ) ].xyz, mix( mix( vec3<f32>( 0.12, 0.2, 0.19 ), vec3<f32>( 0.25, 0.09, 0.05 ), step( 0.92, nodeConst260 ) ), vec3<f32>( 0.3, 0.3, 0.29 ), step( 0.96, nodeConst260 ) ), ( ( step( 0.89, nodeConst260 ) * nodeConst262 ) * 0.8 ) ) * vec3<f32>( mix( 1.0, ( ( nodeConst259 * 0.5 ) + 0.74 ), nodeConst262 ) ) ), mix( vec3<f32>( 0.13, 0.05, 0.022 ), vec3<f32>( 0.24, 0.105, 0.045 ), nodeVar8.x ), ( smoothstep( 0.52, 0.78, ( ( ( ( nodeConst11 * 0.55 ) + ( ( smoothstep( 0.9, 0.0, nodeConst263 ) * nodeConst262 ) * 0.28 ) ) + ( ( ( nodeVar8.x - 0.5 ) * nodeConst9 ) * 0.5 ) ) + ( ( nodeConst259 * 0.2 ) * nodeConst262 ) ) ) * 0.75 ) ) * vec3<f32>( ( ( ( cos( ( v_positionWorld.xz.x * 54.63639397547466 ) ) * smoothstep( 0.05, 0.012, nodeConst261 ) ) * 0.16 ) + 1.0 ) ) ), vec3<f32>( 0.03, 0.024, 0.02 ), ( ( max( smoothstep( ( ( nodeConst261 * 0.7 ) + 0.03 ), 0.012, nodeConst263 ), smoothstep( ( 0.448 - ( nodeConst261 * 0.7 ) ), 0.455, ( abs( ( fract( ( v_positionWorld.xz.x / 0.92 ) ) - 0.5 ) ) * 0.92 ) ) ) * nodeConst262 ) * 0.7 ) );

										} else {


											if ( ( ( nodeConst3 == 19.0 ) || ( nodeConst3 == 38.0 ) ) ) {

												let nodeConst80 = ( nodeVarying9 * vec4<f32>( 255.0 ) );

												if ( nodeConst6 ) {

													nodeVar234 = v_positionWorld.x;

												} else {


													if ( ( nodeConst5.x > nodeConst5.z ) ) {

														nodeVar235 = v_positionWorld.z;

													} else {

														nodeVar235 = v_positionWorld.x;

													}

													nodeVar234 = nodeVar235;

												}

												let nodeConst264 = ( nodeVar234 / 0.5 );
												let nodeConst265 = fwidth( nodeConst264 );
												nodeVar233 = ( nodeUniform5.value[ i32( floor( ( nodeConst80.y + 0.5 ) ) ) ].xyz * vec3<f32>( ( 1.0 - ( ( ( 1.0 - smoothstep( ( 0.3 * 0.5 ), ( nodeConst265 + 0.15 ), abs( ( fract( ( nodeConst264 - 0.5 ) ) - 0.5 ) ) ) ) * ( 1.0 - smoothstep( 0.12, 0.5, nodeConst265 ) ) ) * 0.2 ) ) ) );

											} else {


												if ( ( ( nodeConst3 == 18.0 ) && ( normalWorldGeometry.y > 0.6 ) ) ) {

													let nodeConst80 = ( nodeVarying9 * vec4<f32>( 255.0 ) );
													let nodeConst65 = floor( ( v_positionWorld.xz.y / 0.74 ) );
													let nodeConst66 = vec2<f32>( ( ( v_positionWorld.xz.x / 1.16 ) + ( fn5( u32( ( nodeConst65 + 3100.0 ) ) ) * 0.8 ) ), ( v_positionWorld.xz.y / 0.74 ) );
													let nodeConst67 = fn5( u32( ( ( ( floor( nodeConst66.x ) * 13.0 ) + ( nodeConst65 * 173.0 ) ) + 7700.0 ) ) );
													let nodeConst68 = ( fwidth( v_positionWorld.xz.x ) + fwidth( v_positionWorld.xz.y ) );
													let nodeConst69 = smoothstep( 0.55, 0.12, nodeConst68 );
													let nodeConst70 = mix( 0.5, nodeConst67, nodeConst69 );

													if ( nodeConst6 ) {

														nodeVar237 = v_positionWorld.xz;

													} else {


														if ( ( nodeConst5.x > nodeConst5.z ) ) {

															nodeVar238 = v_positionWorld.z;

														} else {

															nodeVar238 = v_positionWorld.x;

														}

														nodeVar237 = vec2<f32>( nodeVar238, v_positionWorld.y );

													}

													let nodeConst7 = vec2<f32>( ( ( nodeVar237.x * 0.81 ) - ( nodeVar237.y * 0.59 ) ), ( ( nodeVar237.x * 0.59 ) + ( nodeVar237.y * 0.81 ) ) );
													nodeVar8 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 0.37 ) ) + vec2<f32>( 0.53, 0.29 ) ) );
													let nodeConst9 = smoothstep( 45.0, 6.0, length( ( v_positionWorld - render.cameraPosition ) ) );
													let nodeConst76 = fract( ( nodeConst67 * 71.0 ) );
													let nodeConst71 = ( fract( nodeConst66 ) - vec2<f32>( 0.5 ) );
													let nodeConst72 = ( ( 0.028 + ( nodeVar8.x * 0.03 ) ) * 1.0 );
													let nodeConst73 = max( ( ( abs( nodeConst71.x ) * 1.16 ) - ( 0.58 - nodeConst72 ) ), ( ( abs( nodeConst71.y ) * 0.74 ) - ( 0.37 - nodeConst72 ) ) );
													let nodeConst74 = ( smoothstep( ( ( nodeConst68 * -0.7 ) - 0.006 ), ( ( nodeConst68 * 0.7 ) + 0.006 ), nodeConst73 ) * nodeConst69 );
													let nodeConst75 = ( ( smoothstep( -0.05, -0.012, nodeConst73 ) * ( 1.0 - nodeConst74 ) ) * nodeConst9 );
													nodeVar4 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 0.13 ) ) + vec2<f32>( 0.31, 0.17 ) ) );
													nodeVar236 = mix( ( ( ( nodeUniform5.value[ i32( floor( ( nodeConst80.y + 0.5 ) ) ) ].xyz * vec3<f32>( ( ( ( nodeConst70 * 0.36 ) + 0.8 ) * mix( 1.0, ( ( nodeVar8.x * 0.5 ) + 0.75 ), nodeConst9 ) ) ) ) * mix( vec3<f32>( 1.0, 1.0, 1.0 ), vec3<f32>( 1.12, 1.06, 0.96 ), ( step( 0.88, nodeConst76 ) * nodeConst69 ) ) ) * vec3<f32>( ( ( nodeConst75 * 0.22 ) + 1.0 ) ) ), ( nodeUniform5.value[ i32( floor( ( nodeConst80.y + 0.5 ) ) ) ].xyz * vec3<f32>( 0.36, 0.37, 0.31 ) ), max( ( nodeConst74 * 0.9 ), ( ( ( ( smoothstep( 0.03, 0.0, abs( ( ( ( nodeVar4.y * 0.6 ) + ( nodeVar8.y * 0.4 ) ) - 0.5 ) ) ) * step( nodeConst76, 0.22 ) ) * nodeConst69 ) * nodeConst9 ) * 0.7 ) ) );

												} else {


													if ( ( nodeConst3 == 16.0 ) ) {

														let nodeConst80 = ( nodeVarying9 * vec4<f32>( 255.0 ) );

														if ( nodeConst6 ) {

															nodeVar240 = v_positionWorld.xz;

														} else {


															if ( ( nodeConst5.x > nodeConst5.z ) ) {

																nodeVar241 = v_positionWorld.z;

															} else {

																nodeVar241 = v_positionWorld.x;

															}

															nodeVar240 = vec2<f32>( nodeVar241, v_positionWorld.y );

														}

														let nodeConst266 = floor( ( nodeVar240.y / 1.2 ) );
														let nodeConst267 = vec2<f32>( ( ( nodeVar240.x / 2.4 ) + ( tsl_mod_float( nodeConst266, 2.0 ) * 0.5 ) ), ( nodeVar240.y / 1.2 ) );
														let nodeConst81 = floor( ( nodeConst80.w + 0.5 ) );
														let nodeConst268 = fn5( u32( ( ( ( ( floor( nodeConst267.x ) * 7.0 ) + ( nodeConst266 * 113.0 ) ) + nodeConst81 ) + 8200.0 ) ) );

														if ( nodeConst6 ) {

															nodeVar242 = 17.0;

														} else {

															nodeVar242 = 0.0;

														}

														let nodeConst269 = fn5( u32( ( ( ( ( floor( ( nodeVar240.y / 3.6 ) ) * 31.0 ) + nodeConst81 ) + ( floor( ( nodeVar240.x / 9.6 ) ) * nodeVar242 ) ) + 8800.0 ) ) );
														let nodeConst270 = fract( ( fn5( u32( ( ( nodeConst81 * 19.0 ) + 6100.0 ) ) ) * 5.0 ) );

														if ( ( ( nodeConst270 * 3.0 ) > 2.0 ) ) {

															nodeVar243 = vec3<f32>( 0.42, 0.33, 0.15 );

														} else {


															if ( ( ( nodeConst270 * 3.0 ) > 1.0 ) ) {

																nodeVar244 = vec3<f32>( 0.2, 0.36, 0.3 );

															} else {

																nodeVar244 = vec3<f32>( 0.4, 0.15, 0.09 );

															}

															nodeVar243 = nodeVar244;

														}


														if ( nodeConst6 ) {

															nodeVar245 = 0.0;

														} else {

															nodeVar245 = 1.0;

														}

														let nodeConst9 = smoothstep( 45.0, 6.0, length( ( v_positionWorld - render.cameraPosition ) ) );
														let nodeConst7 = vec2<f32>( ( ( nodeVar240.x * 0.81 ) - ( nodeVar240.y * 0.59 ) ), ( ( nodeVar240.x * 0.59 ) + ( nodeVar240.y * 0.81 ) ) );
														nodeVar3 = textureSample( nodeUniform0, nodeUniform0_sampler, ( nodeConst7 * vec2<f32>( 0.021 ) ) );
														nodeVar4 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 0.13 ) ) + vec2<f32>( 0.31, 0.17 ) ) );
														nodeVar8 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 0.37 ) ) + vec2<f32>( 0.53, 0.29 ) ) );
														nodeVar9 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 1.9 ) ) + vec2<f32>( 0.17, 0.71 ) ) );
														let nodeConst10 = smoothstep( 18.0, 4.0, length( ( v_positionWorld - render.cameraPosition ) ) );
														let nodeConst109 = smoothstep( mix( 0.5, 0.545, nodeConst9 ), mix( 0.6, 0.555, nodeConst9 ), ( ( ( nodeVar3.y * 0.7 ) + ( nodeVar4.y * 0.3 ) ) + ( ( ( ( nodeVar8.x - 0.5 ) * nodeConst9 ) + ( ( ( nodeVar9.x - 0.5 ) * nodeConst10 ) * 0.8 ) ) * 0.16 ) ) );
														let nodeConst11 = smoothstep( 0.4, 0.68, ( ( ( nodeVar3.x * 0.6 ) + ( nodeVar4.x * 0.4 ) ) + ( ( ( ( nodeVar8.y - 0.5 ) * nodeConst9 ) + ( ( nodeVar9.x - 0.5 ) * nodeConst10 ) ) * 0.2 ) ) );
														let nodeConst271 = ( ( ( ( ( step( 0.62, fract( ( fn5( u32( ( ( nodeConst81 * 19.0 ) + 6100.0 ) ) ) * 11.0 ) ) ) * smoothstep( 120.0, 300.0, v_positionWorld.y ) ) * nodeVar245 ) * ( 1.0 - nodeConst109 ) ) * ( 1.0 - ( nodeConst11 * 0.5 ) ) ) * 0.6 );
														let nodeConst272 = fwidth( nodeConst267.x );
														let nodeConst273 = fwidth( nodeConst267.y );
														let nodeConst274 = ( 1.0 - ( nodeConst271 / 0.6 ) );

														if ( nodeConst6 ) {

															nodeVar246 = 0.0;

														} else {

															nodeVar246 = smoothstep( 0.45, 0.7, ( fwidth( v_positionWorld.y ) / max( fwidth( nodeVarying7 ), 0.000001 ) ) );

														}

														let nodeConst275 = ( fract( nodeConst267 ) - vec2<f32>( 0.5 ) );
														let nodeConst276 = fwidth( nodeConst267.x );
														let nodeConst277 = ( abs( nodeConst275.x ) * 2.4 );

														if ( nodeConst6 ) {

															nodeVar247 = 0.0;

														} else {

															nodeVar247 = 1.0;

														}

														nodeVar239 = mix( mix( ( ( mix( ( nodeUniform5.value[ i32( floor( ( nodeConst80.y + 0.5 ) ) ) ].xyz * vec3<f32>( ( ( ( nodeConst268 * 0.16 ) + ( nodeConst269 * 0.3 ) ) + 0.78 ) ) ), ( nodeVar243 * vec3<f32>( ( ( nodeConst269 * 0.3 ) + 0.85 ) ) ), nodeConst271 ) * vec3<f32>( ( 1.0 - ( ( ( max( mix( ( 1.0 - smoothstep( 0.006, ( nodeConst272 + 0.006 ), abs( ( fract( nodeConst267.x ) - 0.5 ) ) ) ), 0.012, smoothstep( 0.25, 0.8, nodeConst272 ) ), mix( ( 1.0 - smoothstep( 0.012, ( nodeConst273 + 0.012 ), abs( ( fract( nodeConst267.y ) - 0.5 ) ) ) ), 0.024, smoothstep( 0.25, 0.8, nodeConst273 ) ) ) * 0.34 ) * nodeConst274 ) * nodeVar246 ) ) ) ) * vec3<f32>( ( 1.0 - ( ( ( ( smoothstep( 0.055, 0.035, length( vec2<f32>( ( ( abs( nodeConst275.x ) - 0.32 ) * 2.4 ), ( ( abs( nodeConst275.y ) - 0.27 ) * 1.2 ) ) ) ) * smoothstep( 0.06, 0.015, nodeConst276 ) ) * 0.6 ) * nodeConst274 ) * nodeVar246 ) ) ) ), vec3<f32>( 0.2, 0.085, 0.035 ), ( ( ( ( ( ( ( smoothstep( ( 0.755 - 0.02 ), ( 0.755 + 0.02 ), nodeConst277 ) * ( 1.0 - smoothstep( ( 0.78 - 0.02 ), ( 0.78 + 0.02 ), nodeConst277 ) ) ) * step( 0.62, nodeConst268 ) ) * smoothstep( 0.06, 0.015, nodeConst276 ) ) * nodeVar247 ) * nodeConst274 ) * nodeVar246 ) * ( ( nodeConst10 * 0.15 ) + 0.4 ) ) ), mix( ( nodeUniform5.value[ i32( floor( ( nodeConst80.y + 0.5 ) ) ) ].xyz * vec3<f32>( ( ( nodeConst11 * -0.35 ) + 1.02 ) ) ), mix( vec3<f32>( 0.1, 0.035, 0.018 ), vec3<f32>( 0.24, 0.1, 0.045 ), nodeConst11 ), ( smoothstep( 0.35, 0.75, ( ( nodeConst109 * 0.75 ) + ( nodeConst11 * 0.45 ) ) ) * ( ( nodeConst10 * 0.25 ) + 0.6 ) ) ), step( 1.6, ( nodeUniform5.value[ i32( floor( ( nodeConst80.y + 0.5 ) ) ) ].xyz.x / max( nodeUniform5.value[ i32( floor( ( nodeConst80.y + 0.5 ) ) ) ].xyz.y, 0.001 ) ) ) );

													} else {

														let nodeConst80 = ( nodeVarying9 * vec4<f32>( 255.0 ) );
														nodeVar239 = nodeUniform5.value[ i32( floor( ( nodeConst80.y + 0.5 ) ) ) ].xyz;

													}

													nodeVar236 = nodeVar239;

												}

												nodeVar233 = nodeVar236;

											}

											nodeVar230 = nodeVar233;

										}

										nodeVar228 = nodeVar230;

									}

									nodeVar227 = nodeVar228;

								}

								nodeVar225 = nodeVar227;

							}

							nodeVar141 = nodeVar225;

						}

						nodeVar98 = nodeVar141;

					}

					nodeVar97 = nodeVar98;

				} else {


					if ( nodeConst185 ) {

						let nodeConst80 = ( nodeVarying9 * vec4<f32>( 255.0 ) );
						nodeVar99 = vec4<f32>( ( nodeUniform5.value[ i32( floor( ( nodeConst80.y + 0.5 ) ) ) ].xyz * vec3<f32>( 0.45 ) ), 0.0 );
						normalWorldGeometry = normalize( v_normalWorldGeometry );
						let nodeConst5 = abs( normalWorldGeometry );
						let nodeConst6 = ( nodeConst5.y > 0.6 );
						let nodeConst186 = floor( ( nodeConst80.w / 4.0 ) );

						if ( ( ( ( ( nodeConst3 == 24.0 ) && ( ! nodeConst6 ) ) && ( nodeConst186 > 0.5 ) ) && ( nodeConst186 < 31.5 ) ) ) {

							nodeVar249 = 1.0;

						} else {

							nodeVar249 = 0.0;

						}

						let nodeConst187 = floor( ( nodeConst80.z / 4.0 ) );
						let nodeConst188 = ( ( ( nodeConst80.z - ( nodeConst187 * 4.0 ) ) - 1.0 ) * 0.5 );
						let nodeConst189 = ( nodeConst186 > 31.5 );

						if ( nodeConst189 ) {

							nodeVar250 = 32.0;

						} else {

							nodeVar250 = 0.0;

						}

						let nodeConst190 = max( ( ( nodeConst186 - nodeVar250 ) / 6.0 ), 1.0 );
						let nodeConst191 = ( nodeConst190 * 3.4 );
						let nodeConst192 = max( floor( ( ( nodeConst191 / 2.7 ) + 0.5 ) ), 1.0 );
						let nodeConst193 = ( clamp( nodeConst188, 0.0, 0.9999 ) * nodeConst192 );
						let nodeConst194 = ( nodeConst191 / nodeConst192 );
						let nodeConst195 = ( fract( nodeConst193 ) * nodeConst194 );
						let nodeConst196 = ( ( ( nodeConst80.w - ( nodeConst186 * 4.0 ) ) - 1.0 ) * 0.5 );
						let nodeConst197 = ( nodeConst196 * 3.4 );

						if ( ( ( nodeVar249 * ( ( step( 0.11, nodeConst195 ) * step( nodeConst195, ( nodeConst194 - 0.11 ) ) ) * step( nodeConst197, 2.85 ) ) ) > 0.5 ) ) {

							let nodeConst198 = ( ( ( nodeConst187 * 11.0 ) + ( floor( nodeConst193 ) * 3.0 ) ) + tsl_mod_float( nodeConst187, 7.0 ) );

							if ( ( fn5( u32( ( nodeConst198 + 4.0 ) ) ) > 0.25 ) ) {

								let nodeConst199 = fn5( u32( ( nodeConst198 + 9.0 ) ) );

								if ( ( nodeConst199 < 0.3 ) ) {

									nodeVar251 = vec3<f32>( 0.13, 0.17, 0.145 );

								} else {


									if ( ( nodeConst199 < 0.5 ) ) {

										nodeVar252 = vec3<f32>( 0.22, 0.1, 0.065 );

									} else {


										if ( ( nodeConst199 < 0.72 ) ) {

											nodeVar253 = vec3<f32>( 0.12, 0.15, 0.185 );

										} else {

											nodeVar253 = vec3<f32>( 0.25, 0.245, 0.225 );

										}

										nodeVar252 = nodeVar253;

									}

									nodeVar251 = nodeVar252;

								}


								if ( nodeConst6 ) {

									nodeVar254 = v_positionWorld.xz;

								} else {


									if ( ( nodeConst5.x > nodeConst5.z ) ) {

										nodeVar255 = v_positionWorld.z;

									} else {

										nodeVar255 = v_positionWorld.x;

									}

									nodeVar254 = vec2<f32>( nodeVar255, v_positionWorld.y );

								}

								let nodeConst7 = vec2<f32>( ( ( nodeVar254.x * 0.81 ) - ( nodeVar254.y * 0.59 ) ), ( ( nodeVar254.x * 0.59 ) + ( nodeVar254.y * 0.81 ) ) );
								nodeVar4 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 0.13 ) ) + vec2<f32>( 0.31, 0.17 ) ) );
								nodeVar3 = textureSample( nodeUniform0, nodeUniform0_sampler, ( nodeConst7 * vec2<f32>( 0.021 ) ) );
								let nodeConst200 = ( ( nodeVar4.x * 0.6 ) + ( nodeVar3.y * 0.4 ) );
								let nodeConst201 = smoothstep( 0.35, 0.75, ( ( nodeConst200 * 0.75 ) + ( smoothstep( 0.9, 0.05, nodeConst197 ) * 0.45 ) ) );

								if ( nodeConst185 ) {

									let nodeConst202 = ( ( ( nodeConst195 - ( nodeConst194 * 0.5 ) ) / 0.5 ) + 1.0 );
									let nodeConst203 = floor( ( fn5( u32( ( ( ( nodeConst198 * 5.0 ) + ( floor( nodeConst202 ) * 3.0 ) ) + 200.0 ) ) ) * 7.99 ) );
									let nodeConst204 = ( ( ( nodeConst197 - 1.55 ) / 0.5 ) + 0.5 );
									nodeVar256 = vec2<f32>( ( ( tsl_mod_float( nodeConst203, 4.0 ) + fract( nodeConst202 ) ) / 4.0 ), ( 1.0 - ( ( ( floor( ( nodeConst203 / 4.0 ) ) + 8.0 ) + ( 1.0 - nodeConst204 ) ) / 10.0 ) ) );

								} else {


									if ( ( nodeConst190 < 1.45 ) ) {

										nodeVar257 = 1.0;

									} else {


										if ( ( nodeConst190 < 2.4 ) ) {

											nodeVar258 = 2.0;

										} else {

											nodeVar258 = 4.0;

										}

										nodeVar257 = nodeVar258;

									}


									if ( nodeConst189 ) {

										nodeVar259 = ( 1.0 - nodeConst196 );

									} else {

										nodeVar259 = nodeConst188;

									}

									let nodeConst205 = ( clamp( nodeVar259, 0.0, 0.999 ) * nodeVar257 );
									let nodeConst206 = floor( nodeConst205 );

									if ( nodeConst189 ) {

										let nodeConst207 = ( nodeConst190 / nodeVar257 );
										let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
										nodeVar260 = ( ( ( nodeConst188 - 0.5 ) / nodeConst208 ) + 0.5 );

									} else {

										let nodeConst207 = ( nodeConst190 / nodeVar257 );
										let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
										let nodeConst209 = ( ( ( ( fract( nodeConst205 ) - 0.5 ) * nodeConst207 ) / nodeConst208 ) + 0.5 );
										nodeVar260 = nodeConst209;

									}


									if ( nodeConst189 ) {

										let nodeConst207 = ( nodeConst190 / nodeVar257 );
										let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
										let nodeConst209 = ( ( ( ( fract( nodeConst205 ) - 0.5 ) * nodeConst207 ) / nodeConst208 ) + 0.5 );
										nodeVar261 = ( 1.0 - nodeConst209 );

									} else {

										let nodeConst207 = ( nodeConst190 / nodeVar257 );
										let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
										nodeVar261 = ( ( ( nodeConst196 - 0.5 ) / nodeConst208 ) + 0.5 );

									}

									nodeVar256 = vec2<f32>( ( ( ( ( 4.0 - nodeVar257 ) + nodeConst206 ) + nodeVar260 ) / 4.0 ), ( 1.0 - ( ( tsl_mod_float( nodeConst187, 8.0 ) + ( 1.0 - nodeVar261 ) ) / 10.0 ) ) );

								}

								nodeVar113 = textureSample( nodeUniform6, nodeUniform6_sampler, nodeVar256 );

								if ( nodeConst185 ) {

									let nodeConst202 = ( ( ( nodeConst195 - ( nodeConst194 * 0.5 ) ) / 0.5 ) + 1.0 );
									let nodeConst204 = ( ( ( nodeConst197 - 1.55 ) / 0.5 ) + 0.5 );
									nodeVar262 = ( ( ( ( step( 0.0, nodeConst202 ) * step( nodeConst202, 1.999 ) ) * step( abs( ( fract( nodeConst202 ) - 0.5 ) ), 0.44 ) ) * step( 0.0, nodeConst204 ) ) * step( nodeConst204, 1.0 ) );

								} else {


									if ( nodeConst189 ) {


										if ( ( nodeConst190 < 1.45 ) ) {

											nodeVar264 = 1.0;

										} else {


											if ( ( nodeConst190 < 2.4 ) ) {

												nodeVar265 = 2.0;

											} else {

												nodeVar265 = 4.0;

											}

											nodeVar264 = nodeVar265;

										}

										let nodeConst207 = ( nodeConst190 / nodeVar264 );
										let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
										nodeVar263 = ( ( ( nodeConst188 - 0.5 ) / nodeConst208 ) + 0.5 );

									} else {


										if ( nodeConst189 ) {

											nodeVar266 = ( 1.0 - nodeConst196 );

										} else {

											nodeVar266 = nodeConst188;

										}


										if ( ( nodeConst190 < 1.45 ) ) {

											nodeVar267 = 1.0;

										} else {


											if ( ( nodeConst190 < 2.4 ) ) {

												nodeVar268 = 2.0;

											} else {

												nodeVar268 = 4.0;

											}

											nodeVar267 = nodeVar268;

										}

										let nodeConst205 = ( clamp( nodeVar266, 0.0, 0.999 ) * nodeVar267 );
										let nodeConst207 = ( nodeConst190 / nodeVar267 );
										let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
										let nodeConst209 = ( ( ( ( fract( nodeConst205 ) - 0.5 ) * nodeConst207 ) / nodeConst208 ) + 0.5 );
										nodeVar263 = nodeConst209;

									}


									if ( nodeConst189 ) {


										if ( nodeConst189 ) {

											nodeVar270 = ( 1.0 - nodeConst196 );

										} else {

											nodeVar270 = nodeConst188;

										}


										if ( ( nodeConst190 < 1.45 ) ) {

											nodeVar271 = 1.0;

										} else {


											if ( ( nodeConst190 < 2.4 ) ) {

												nodeVar272 = 2.0;

											} else {

												nodeVar272 = 4.0;

											}

											nodeVar271 = nodeVar272;

										}

										let nodeConst205 = ( clamp( nodeVar270, 0.0, 0.999 ) * nodeVar271 );
										let nodeConst207 = ( nodeConst190 / nodeVar271 );
										let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
										let nodeConst209 = ( ( ( ( fract( nodeConst205 ) - 0.5 ) * nodeConst207 ) / nodeConst208 ) + 0.5 );
										nodeVar269 = ( 1.0 - nodeConst209 );

									} else {


										if ( ( nodeConst190 < 1.45 ) ) {

											nodeVar273 = 1.0;

										} else {


											if ( ( nodeConst190 < 2.4 ) ) {

												nodeVar274 = 2.0;

											} else {

												nodeVar274 = 4.0;

											}

											nodeVar273 = nodeVar274;

										}

										let nodeConst207 = ( nodeConst190 / nodeVar273 );
										let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
										nodeVar269 = ( ( ( nodeConst196 - 0.5 ) / nodeConst208 ) + 0.5 );

									}

									nodeVar262 = ( ( ( ( step( 0.0, nodeVar263 ) * step( nodeVar263, 1.0 ) ) * step( 0.0, nodeVar269 ) ) * step( nodeVar269, 1.0 ) ) * step( 0.5, nodeConst186 ) );

								}

								let nodeConst210 = ( nodeVar113.x * nodeVar262 );
								let nodeConst211 = fract( ( nodeConst197 / 0.115 ) );

								if ( ( nodeConst5.x > nodeConst5.z ) ) {

									nodeVar275 = v_positionWorld.z;

								} else {

									nodeVar275 = v_positionWorld.x;

								}

								let nodeConst212 = smoothstep( 0.09, 0.025, max( fwidth( nodeVar275 ), fwidth( v_positionWorld.y ) ) );
								nodeVar8 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 0.37 ) ) + vec2<f32>( 0.53, 0.29 ) ) );
								let nodeConst9 = smoothstep( 45.0, 6.0, length( ( v_positionWorld - render.cameraPosition ) ) );
								nodeVar9 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 1.9 ) ) + vec2<f32>( 0.17, 0.71 ) ) );
								let nodeConst10 = smoothstep( 18.0, 4.0, length( ( v_positionWorld - render.cameraPosition ) ) );
								let nodeConst11 = smoothstep( 0.4, 0.68, ( ( ( nodeVar3.x * 0.6 ) + ( nodeVar4.x * 0.4 ) ) + ( ( ( ( nodeVar8.y - 0.5 ) * nodeConst9 ) + ( ( nodeVar9.x - 0.5 ) * nodeConst10 ) ) * 0.2 ) ) );
								nodeVar99 = vec4<f32>( ( mix( ( mix( mix( nodeVar251, mix( vec3<f32>( 0.15, 0.06, 0.028 ), vec3<f32>( 0.24, 0.11, 0.045 ), nodeConst200 ), ( nodeConst201 * 0.85 ) ), vec3<f32>( 0.42, 0.39, 0.31 ), ( ( nodeConst210 * 0.75 ) * ( 1.0 - ( nodeConst201 * 0.8 ) ) ) ) * vec3<f32>( mix( 0.86, mix( 0.55, 1.12, ( smoothstep( 0.05, 0.5, nodeConst211 ) * smoothstep( 1.0, 0.8, nodeConst211 ) ) ), nodeConst212 ) ) ), vec3<f32>( 0.05, 0.048, 0.045 ), step( nodeConst197, 0.13 ) ) * vec3<f32>( ( 1.0 - ( nodeConst11 * 0.45 ) ) ) ), 0.0 );
								

							} else {

								let nodeConst213 = ( fn5( u32( ( nodeConst198 + 12.0 ) ) ) + 2.1 );
								let nodeConst214 = normalize( ( v_positionWorld - render.cameraPosition ) );
								let nodeConst215 = max( ( - dot( nodeConst214, normalWorldGeometry ) ), 0.06 );
								let nodeConst216 = ( nodeConst213 / nodeConst215 );
								let nodeConst217 = dot( nodeConst214, vec3<f32>( normalWorldGeometry.z, 0.0, ( - normalWorldGeometry.x ) ) );

								if ( ( nodeConst217 > 0.0 ) ) {

									nodeVar277 = ( ( nodeConst194 - 0.11 ) - nodeConst195 );

								} else {

									nodeVar277 = ( nodeConst195 - 0.11 );

								}

								let nodeConst218 = ( nodeVar277 / max( abs( nodeConst217 ), 0.001 ) );

								if ( ( nodeConst214.y > 0.0 ) ) {

									nodeVar278 = ( 2.85 - nodeConst197 );

								} else {

									nodeVar278 = nodeConst197;

								}

								let nodeConst219 = ( nodeVar278 / max( abs( nodeConst214.y ), 0.001 ) );

								if ( ( nodeConst216 < min( nodeConst218, nodeConst219 ) ) ) {

									let nodeConst220 = min( nodeConst216, min( nodeConst218, nodeConst219 ) );
									let nodeConst221 = vec3<f32>( ( nodeConst195 + ( nodeConst217 * nodeConst220 ) ), ( nodeConst197 + ( nodeConst214.y * nodeConst220 ) ), ( nodeConst215 * nodeConst220 ) );
									let nodeConst222 = ( nodeConst221.y / 0.42 );
									let nodeConst223 = ( fract( nodeConst222 ) - 0.1 );
									let nodeConst224 = floor( nodeConst222 );
									let nodeConst225 = ( ( nodeConst221.x / 0.17 ) + ( fn5( u32( ( nodeConst224 + nodeConst198 ) ) ) * 3.0 ) );
									let nodeConst226 = fn5( u32( ( ( ( floor( ( nodeConst225 / 3.4 ) ) + ( nodeConst224 * 57.0 ) ) + ( nodeConst198 * 7.0 ) ) + 1000.0 ) ) );
									let nodeConst227 = fn5( u32( ( nodeConst226 * 977.0 ) ) );

									if ( ( nodeConst227 < 0.4 ) ) {

										nodeVar279 = vec3<f32>( 0.34, 0.09, 0.05 );

									} else {


										if ( ( nodeConst227 < 0.55 ) ) {

											nodeVar280 = vec3<f32>( 0.4, 0.27, 0.08 );

										} else {


											if ( ( nodeConst227 < 0.72 ) ) {

												nodeVar281 = vec3<f32>( 0.12, 0.2, 0.12 );

											} else {


												if ( ( nodeConst227 < 0.88 ) ) {

													nodeVar282 = vec3<f32>( 0.42, 0.36, 0.25 );

												} else {

													nodeVar282 = vec3<f32>( 0.1, 0.17, 0.22 );

												}

												nodeVar281 = nodeVar282;

											}

											nodeVar280 = nodeVar281;

										}

										nodeVar279 = nodeVar280;

									}

									let nodeConst228 = abs( ( fract( nodeConst225 ) - 0.5 ) );

									if ( ( nodeConst5.x > nodeConst5.z ) ) {

										nodeVar283 = v_positionWorld.z;

									} else {

										nodeVar283 = v_positionWorld.x;

									}

									let nodeConst212 = smoothstep( 0.09, 0.025, max( fwidth( nodeVar283 ), fwidth( v_positionWorld.y ) ) );
									nodeVar276 = mix( vec3<f32>( 0.14, 0.095, 0.06 ), mix( mix( ( vec3<f32>( 0.1, 0.068, 0.042 ) * vec3<f32>( ( ( smoothstep( 0.9, 0.2, nodeConst223 ) * 0.7 ) + 0.45 ) ) ), ( ( nodeVar279 * vec3<f32>( 0.75 ) ) * vec3<f32>( ( ( nodeConst228 * -1.1 ) + 1.15 ) ) ), ( ( ( ( ( step( 0.0, nodeConst223 ) * step( nodeConst223, ( ( ( nodeConst226 * 0.4 ) + 0.34 ) - ( ( ( nodeConst228 * nodeConst228 ) * nodeConst228 ) * 1.6 ) ) ) ) * step( nodeConst228, ( ( nodeConst226 * 0.12 ) + 0.32 ) ) ) * step( 0.2, nodeConst227 ) ) * step( 0.07, fn5( u32( ( ( floor( nodeConst225 ) + ( nodeConst224 * 31.0 ) ) + nodeConst198 ) ) ) ) ) * step( 0.5, nodeConst224 ) ) ), vec3<f32>( 0.17, 0.1, 0.05 ), step( nodeConst223, 0.0 ) ), nodeConst212 );

								} else {


									if ( ( nodeConst218 < nodeConst219 ) ) {

										nodeVar284 = vec3<f32>( 0.2, 0.17, 0.125 );

									} else {


										if ( ( nodeConst214.y > 0.0 ) ) {

											nodeVar285 = vec3<f32>( 0.11, 0.095, 0.075 );

										} else {

											nodeVar285 = vec3<f32>( 0.13, 0.105, 0.085 );

										}

										nodeVar284 = nodeVar285;

									}

									nodeVar276 = nodeVar284;

								}

								nodeVar138 = nodeVar276;
								let nodeConst220 = min( nodeConst216, min( nodeConst218, nodeConst219 ) );
								let nodeConst221 = vec3<f32>( ( nodeConst195 + ( nodeConst217 * nodeConst220 ) ), ( nodeConst197 + ( nodeConst214.y * nodeConst220 ) ), ( nodeConst215 * nodeConst220 ) );
								let nodeConst229 = vec3<f32>( ( nodeConst194 * ( ( fn5( u32( ( nodeConst198 + 15.0 ) ) ) * 0.4 ) + 0.3 ) ), 2.3, ( nodeConst213 * 0.55 ) );
								let nodeConst230 = ( nodeConst221 - nodeConst229 );
								let nodeConst231 = dot( nodeConst230, nodeConst230 );
								nodeVar139 = ( 1.5 / ( ( ( ( nodeConst231 * nodeConst231 ) * 0.55 ) + nodeConst231 ) + 0.4 ) );
								let nodeConst232 = ( ( ( fn5( u32( ( nodeConst198 + 21.0 ) ) ) * 0.4 ) + 0.85 ) / nodeConst215 );
								let nodeConst233 = abs( ( ( nodeConst195 + ( nodeConst217 * nodeConst232 ) ) - ( nodeConst194 * ( ( fn5( u32( ( nodeConst198 + 22.0 ) ) ) * 0.45 ) + 0.2 ) ) ) );
								let nodeConst234 = ( nodeConst233 / 0.1 );
								let nodeConst235 = ( nodeConst197 + ( nodeConst214.y * nodeConst232 ) );
								let nodeConst236 = ( ( nodeConst235 - 1.58 ) / 0.135 );
								let nodeConst237 = ( ( max( step( ( ( nodeConst234 * nodeConst234 ) + ( nodeConst236 * nodeConst236 ) ), 1.0 ), step( nodeConst233, ( mix( 0.17, 0.23, smoothstep( 0.9, 1.3, nodeConst235 ) ) * smoothstep( 1.47, 1.36, nodeConst235 ) ) ) ) * step( nodeConst232, nodeConst220 ) ) * step( 0.25, fn5( u32( ( nodeConst198 + 23.0 ) ) ) ) );
								nodeVar138 = mix( nodeVar138, vec3<f32>( 0.07, 0.06, 0.06 ), nodeConst237 );
								nodeVar139 = mix( nodeVar139, 0.45, nodeConst237 );
								let nodeConst238 = ( 0.35 / nodeConst215 );
								let nodeConst239 = ( nodeConst197 + ( nodeConst214.y * nodeConst238 ) );
								let nodeConst240 = step( 0.8500000000000001, nodeConst239 );
								let nodeConst241 = ( ( step( nodeConst239, 0.92 ) * step( ( nodeConst195 + ( nodeConst217 * nodeConst238 ) ), ( nodeConst194 - 1.0 ) ) ) * step( nodeConst238, nodeConst220 ) );
								nodeVar138 = mix( nodeVar138, mix( vec3<f32>( 0.11, 0.06, 0.035 ), vec3<f32>( 0.3, 0.24, 0.17 ), nodeConst240 ), nodeConst241 );
								nodeVar139 = mix( nodeVar139, mix( 0.16, 1.0, nodeConst240 ), nodeConst241 );
								let nodeConst242 = ( nodeConst229.z / nodeConst215 );
								let nodeConst243 = ( ( nodeConst195 + ( nodeConst217 * nodeConst242 ) ) - nodeConst229.x );
								let nodeConst244 = ( ( nodeConst197 + ( nodeConst214.y * nodeConst242 ) ) - nodeConst229.y );
								let nodeConst245 = ( step( ( ( nodeConst243 * nodeConst243 ) + ( nodeConst244 * nodeConst244 ) ), 0.006 ) * step( nodeConst242, nodeConst220 ) );
								nodeVar99 = vec4<f32>( mix( nodeVar138, vec3<f32>( 1.0, 1.0, 1.0 ), nodeConst245 ), max( mix( nodeVar139, 4.0, nodeConst245 ), 0.02 ) );
								

							}

							

						}


						if ( ( nodeVar99.w > 0.0 ) ) {

							nodeVar286 = 0.25;

						} else {

							nodeVar286 = 1.0;

						}

						nodeVar248 = ( nodeVar99.xyz * vec3<f32>( nodeVar286 ) );

					} else {


						if ( ( nodeConst3 == 20.0 ) ) {

							let nodeConst80 = ( nodeVarying9 * vec4<f32>( 255.0 ) );
							let nodeConst187 = floor( ( nodeConst80.z / 4.0 ) );
							let nodeConst186 = floor( ( nodeConst80.w / 4.0 ) );
							let nodeConst246 = fn5( u32( ( ( nodeConst187 * 17.0 ) + nodeConst186 ) ) );
							let nodeConst247 = step( nodeConst246, 0.42 );

							if ( ( nodeConst247 > 0.5 ) ) {

								let nodeConst248 = fn5( u32( ( ( ( nodeConst187 * 3.0 ) + ( nodeConst186 * 7.0 ) ) + 40.0 ) ) );

								if ( ( nodeConst248 < 0.3 ) ) {

									nodeVar289 = vec3<f32>( 1.0, 0.36, 0.08 );

								} else {


									if ( ( nodeConst248 < 0.5 ) ) {

										nodeVar290 = vec3<f32>( 1.0, 0.1, 0.05 );

									} else {


										if ( ( nodeConst248 < 0.62 ) ) {

											nodeVar291 = vec3<f32>( 0.16, 0.8, 0.62 );

										} else {

											nodeVar291 = nodeUniform5.value[ i32( floor( ( nodeConst80.y + 0.5 ) ) ) ].xyz;

										}

										nodeVar290 = nodeVar291;

									}

									nodeVar289 = nodeVar290;

								}


								if ( nodeConst185 ) {

									let nodeConst188 = ( ( ( nodeConst80.z - ( nodeConst187 * 4.0 ) ) - 1.0 ) * 0.5 );
									let nodeConst189 = ( nodeConst186 > 31.5 );

									if ( nodeConst189 ) {

										nodeVar293 = 32.0;

									} else {

										nodeVar293 = 0.0;

									}

									let nodeConst190 = max( ( ( nodeConst186 - nodeVar293 ) / 6.0 ), 1.0 );
									let nodeConst191 = ( nodeConst190 * 3.4 );
									let nodeConst192 = max( floor( ( ( nodeConst191 / 2.7 ) + 0.5 ) ), 1.0 );
									let nodeConst193 = ( clamp( nodeConst188, 0.0, 0.9999 ) * nodeConst192 );
									let nodeConst198 = ( ( ( nodeConst187 * 11.0 ) + ( floor( nodeConst193 ) * 3.0 ) ) + tsl_mod_float( nodeConst187, 7.0 ) );
									let nodeConst194 = ( nodeConst191 / nodeConst192 );
									let nodeConst195 = ( fract( nodeConst193 ) * nodeConst194 );
									let nodeConst202 = ( ( ( nodeConst195 - ( nodeConst194 * 0.5 ) ) / 0.5 ) + 1.0 );
									let nodeConst203 = floor( ( fn5( u32( ( ( ( nodeConst198 * 5.0 ) + ( floor( nodeConst202 ) * 3.0 ) ) + 200.0 ) ) ) * 7.99 ) );
									let nodeConst196 = ( ( ( nodeConst80.w - ( nodeConst186 * 4.0 ) ) - 1.0 ) * 0.5 );
									let nodeConst197 = ( nodeConst196 * 3.4 );
									let nodeConst204 = ( ( ( nodeConst197 - 1.55 ) / 0.5 ) + 0.5 );
									nodeVar292 = vec2<f32>( ( ( tsl_mod_float( nodeConst203, 4.0 ) + fract( nodeConst202 ) ) / 4.0 ), ( 1.0 - ( ( ( floor( ( nodeConst203 / 4.0 ) ) + 8.0 ) + ( 1.0 - nodeConst204 ) ) / 10.0 ) ) );

								} else {

									let nodeConst189 = ( nodeConst186 > 31.5 );

									if ( nodeConst189 ) {

										nodeVar295 = 32.0;

									} else {

										nodeVar295 = 0.0;

									}

									let nodeConst190 = max( ( ( nodeConst186 - nodeVar295 ) / 6.0 ), 1.0 );

									if ( ( nodeConst190 < 1.45 ) ) {

										nodeVar294 = 1.0;

									} else {


										if ( ( nodeConst190 < 2.4 ) ) {

											nodeVar296 = 2.0;

										} else {

											nodeVar296 = 4.0;

										}

										nodeVar294 = nodeVar296;

									}


									if ( nodeConst189 ) {

										let nodeConst196 = ( ( ( nodeConst80.w - ( nodeConst186 * 4.0 ) ) - 1.0 ) * 0.5 );
										nodeVar297 = ( 1.0 - nodeConst196 );

									} else {

										let nodeConst188 = ( ( ( nodeConst80.z - ( nodeConst187 * 4.0 ) ) - 1.0 ) * 0.5 );
										nodeVar297 = nodeConst188;

									}

									let nodeConst205 = ( clamp( nodeVar297, 0.0, 0.999 ) * nodeVar294 );
									let nodeConst206 = floor( nodeConst205 );

									if ( nodeConst189 ) {

										let nodeConst188 = ( ( ( nodeConst80.z - ( nodeConst187 * 4.0 ) ) - 1.0 ) * 0.5 );
										let nodeConst207 = ( nodeConst190 / nodeVar294 );
										let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
										nodeVar298 = ( ( ( nodeConst188 - 0.5 ) / nodeConst208 ) + 0.5 );

									} else {

										let nodeConst207 = ( nodeConst190 / nodeVar294 );
										let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
										let nodeConst209 = ( ( ( ( fract( nodeConst205 ) - 0.5 ) * nodeConst207 ) / nodeConst208 ) + 0.5 );
										nodeVar298 = nodeConst209;

									}


									if ( nodeConst189 ) {

										let nodeConst207 = ( nodeConst190 / nodeVar294 );
										let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
										let nodeConst209 = ( ( ( ( fract( nodeConst205 ) - 0.5 ) * nodeConst207 ) / nodeConst208 ) + 0.5 );
										nodeVar299 = ( 1.0 - nodeConst209 );

									} else {

										let nodeConst196 = ( ( ( nodeConst80.w - ( nodeConst186 * 4.0 ) ) - 1.0 ) * 0.5 );
										let nodeConst207 = ( nodeConst190 / nodeVar294 );
										let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
										nodeVar299 = ( ( ( nodeConst196 - 0.5 ) / nodeConst208 ) + 0.5 );

									}

									nodeVar292 = vec2<f32>( ( ( ( ( 4.0 - nodeVar294 ) + nodeConst206 ) + nodeVar298 ) / 4.0 ), ( 1.0 - ( ( tsl_mod_float( nodeConst187, 8.0 ) + ( 1.0 - nodeVar299 ) ) / 10.0 ) ) );

								}

								nodeVar113 = textureSample( nodeUniform6, nodeUniform6_sampler, nodeVar292 );

								if ( nodeConst185 ) {

									let nodeConst188 = ( ( ( nodeConst80.z - ( nodeConst187 * 4.0 ) ) - 1.0 ) * 0.5 );
									let nodeConst189 = ( nodeConst186 > 31.5 );

									if ( nodeConst189 ) {

										nodeVar301 = 32.0;

									} else {

										nodeVar301 = 0.0;

									}

									let nodeConst190 = max( ( ( nodeConst186 - nodeVar301 ) / 6.0 ), 1.0 );
									let nodeConst191 = ( nodeConst190 * 3.4 );
									let nodeConst192 = max( floor( ( ( nodeConst191 / 2.7 ) + 0.5 ) ), 1.0 );
									let nodeConst193 = ( clamp( nodeConst188, 0.0, 0.9999 ) * nodeConst192 );
									let nodeConst194 = ( nodeConst191 / nodeConst192 );
									let nodeConst195 = ( fract( nodeConst193 ) * nodeConst194 );
									let nodeConst202 = ( ( ( nodeConst195 - ( nodeConst194 * 0.5 ) ) / 0.5 ) + 1.0 );
									let nodeConst196 = ( ( ( nodeConst80.w - ( nodeConst186 * 4.0 ) ) - 1.0 ) * 0.5 );
									let nodeConst197 = ( nodeConst196 * 3.4 );
									let nodeConst204 = ( ( ( nodeConst197 - 1.55 ) / 0.5 ) + 0.5 );
									nodeVar300 = ( ( ( ( step( 0.0, nodeConst202 ) * step( nodeConst202, 1.999 ) ) * step( abs( ( fract( nodeConst202 ) - 0.5 ) ), 0.44 ) ) * step( 0.0, nodeConst204 ) ) * step( nodeConst204, 1.0 ) );

								} else {

									let nodeConst189 = ( nodeConst186 > 31.5 );

									if ( nodeConst189 ) {

										let nodeConst188 = ( ( ( nodeConst80.z - ( nodeConst187 * 4.0 ) ) - 1.0 ) * 0.5 );

										if ( nodeConst189 ) {

											nodeVar303 = 32.0;

										} else {

											nodeVar303 = 0.0;

										}

										let nodeConst190 = max( ( ( nodeConst186 - nodeVar303 ) / 6.0 ), 1.0 );

										if ( ( nodeConst190 < 1.45 ) ) {

											nodeVar304 = 1.0;

										} else {


											if ( ( nodeConst190 < 2.4 ) ) {

												nodeVar305 = 2.0;

											} else {

												nodeVar305 = 4.0;

											}

											nodeVar304 = nodeVar305;

										}

										let nodeConst207 = ( nodeConst190 / nodeVar304 );
										let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
										nodeVar302 = ( ( ( nodeConst188 - 0.5 ) / nodeConst208 ) + 0.5 );

									} else {


										if ( nodeConst189 ) {

											let nodeConst196 = ( ( ( nodeConst80.w - ( nodeConst186 * 4.0 ) ) - 1.0 ) * 0.5 );
											nodeVar306 = ( 1.0 - nodeConst196 );

										} else {

											let nodeConst188 = ( ( ( nodeConst80.z - ( nodeConst187 * 4.0 ) ) - 1.0 ) * 0.5 );
											nodeVar306 = nodeConst188;

										}


										if ( nodeConst189 ) {

											nodeVar308 = 32.0;

										} else {

											nodeVar308 = 0.0;

										}

										let nodeConst190 = max( ( ( nodeConst186 - nodeVar308 ) / 6.0 ), 1.0 );

										if ( ( nodeConst190 < 1.45 ) ) {

											nodeVar307 = 1.0;

										} else {


											if ( ( nodeConst190 < 2.4 ) ) {

												nodeVar309 = 2.0;

											} else {

												nodeVar309 = 4.0;

											}

											nodeVar307 = nodeVar309;

										}

										let nodeConst205 = ( clamp( nodeVar306, 0.0, 0.999 ) * nodeVar307 );
										let nodeConst207 = ( nodeConst190 / nodeVar307 );
										let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
										let nodeConst209 = ( ( ( ( fract( nodeConst205 ) - 0.5 ) * nodeConst207 ) / nodeConst208 ) + 0.5 );
										nodeVar302 = nodeConst209;

									}


									if ( nodeConst189 ) {


										if ( nodeConst189 ) {

											let nodeConst196 = ( ( ( nodeConst80.w - ( nodeConst186 * 4.0 ) ) - 1.0 ) * 0.5 );
											nodeVar311 = ( 1.0 - nodeConst196 );

										} else {

											let nodeConst188 = ( ( ( nodeConst80.z - ( nodeConst187 * 4.0 ) ) - 1.0 ) * 0.5 );
											nodeVar311 = nodeConst188;

										}


										if ( nodeConst189 ) {

											nodeVar313 = 32.0;

										} else {

											nodeVar313 = 0.0;

										}

										let nodeConst190 = max( ( ( nodeConst186 - nodeVar313 ) / 6.0 ), 1.0 );

										if ( ( nodeConst190 < 1.45 ) ) {

											nodeVar312 = 1.0;

										} else {


											if ( ( nodeConst190 < 2.4 ) ) {

												nodeVar314 = 2.0;

											} else {

												nodeVar314 = 4.0;

											}

											nodeVar312 = nodeVar314;

										}

										let nodeConst205 = ( clamp( nodeVar311, 0.0, 0.999 ) * nodeVar312 );
										let nodeConst207 = ( nodeConst190 / nodeVar312 );
										let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
										let nodeConst209 = ( ( ( ( fract( nodeConst205 ) - 0.5 ) * nodeConst207 ) / nodeConst208 ) + 0.5 );
										nodeVar310 = ( 1.0 - nodeConst209 );

									} else {

										let nodeConst196 = ( ( ( nodeConst80.w - ( nodeConst186 * 4.0 ) ) - 1.0 ) * 0.5 );

										if ( nodeConst189 ) {

											nodeVar315 = 32.0;

										} else {

											nodeVar315 = 0.0;

										}

										let nodeConst190 = max( ( ( nodeConst186 - nodeVar315 ) / 6.0 ), 1.0 );

										if ( ( nodeConst190 < 1.45 ) ) {

											nodeVar316 = 1.0;

										} else {


											if ( ( nodeConst190 < 2.4 ) ) {

												nodeVar317 = 2.0;

											} else {

												nodeVar317 = 4.0;

											}

											nodeVar316 = nodeVar317;

										}

										let nodeConst207 = ( nodeConst190 / nodeVar316 );
										let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
										nodeVar310 = ( ( ( nodeConst196 - 0.5 ) / nodeConst208 ) + 0.5 );

									}

									nodeVar300 = ( ( ( ( step( 0.0, nodeVar302 ) * step( nodeVar302, 1.0 ) ) * step( 0.0, nodeVar310 ) ) * step( nodeVar310, 1.0 ) ) * step( 0.5, nodeConst186 ) );

								}

								let nodeConst210 = ( nodeVar113.x * nodeVar300 );
								nodeVar288 = mix( vec3<f32>( 0.022, 0.022, 0.026 ), ( ( nodeVar289 * vec3<f32>( 0.3 ) ) + vec3<f32>( 0.06 ) ), nodeConst210 );

							} else {

								let nodeConst249 = step( 0.8, nodeConst246 );

								if ( ( nodeConst249 > 0.5 ) ) {


									if ( nodeConst185 ) {

										let nodeConst188 = ( ( ( nodeConst80.z - ( nodeConst187 * 4.0 ) ) - 1.0 ) * 0.5 );
										let nodeConst189 = ( nodeConst186 > 31.5 );

										if ( nodeConst189 ) {

											nodeVar320 = 32.0;

										} else {

											nodeVar320 = 0.0;

										}

										let nodeConst190 = max( ( ( nodeConst186 - nodeVar320 ) / 6.0 ), 1.0 );
										let nodeConst191 = ( nodeConst190 * 3.4 );
										let nodeConst192 = max( floor( ( ( nodeConst191 / 2.7 ) + 0.5 ) ), 1.0 );
										let nodeConst193 = ( clamp( nodeConst188, 0.0, 0.9999 ) * nodeConst192 );
										let nodeConst198 = ( ( ( nodeConst187 * 11.0 ) + ( floor( nodeConst193 ) * 3.0 ) ) + tsl_mod_float( nodeConst187, 7.0 ) );
										let nodeConst194 = ( nodeConst191 / nodeConst192 );
										let nodeConst195 = ( fract( nodeConst193 ) * nodeConst194 );
										let nodeConst202 = ( ( ( nodeConst195 - ( nodeConst194 * 0.5 ) ) / 0.5 ) + 1.0 );
										let nodeConst203 = floor( ( fn5( u32( ( ( ( nodeConst198 * 5.0 ) + ( floor( nodeConst202 ) * 3.0 ) ) + 200.0 ) ) ) * 7.99 ) );
										let nodeConst196 = ( ( ( nodeConst80.w - ( nodeConst186 * 4.0 ) ) - 1.0 ) * 0.5 );
										let nodeConst197 = ( nodeConst196 * 3.4 );
										let nodeConst204 = ( ( ( nodeConst197 - 1.55 ) / 0.5 ) + 0.5 );
										nodeVar319 = vec2<f32>( ( ( tsl_mod_float( nodeConst203, 4.0 ) + fract( nodeConst202 ) ) / 4.0 ), ( 1.0 - ( ( ( floor( ( nodeConst203 / 4.0 ) ) + 8.0 ) + ( 1.0 - nodeConst204 ) ) / 10.0 ) ) );

									} else {

										let nodeConst189 = ( nodeConst186 > 31.5 );

										if ( nodeConst189 ) {

											nodeVar322 = 32.0;

										} else {

											nodeVar322 = 0.0;

										}

										let nodeConst190 = max( ( ( nodeConst186 - nodeVar322 ) / 6.0 ), 1.0 );

										if ( ( nodeConst190 < 1.45 ) ) {

											nodeVar321 = 1.0;

										} else {


											if ( ( nodeConst190 < 2.4 ) ) {

												nodeVar323 = 2.0;

											} else {

												nodeVar323 = 4.0;

											}

											nodeVar321 = nodeVar323;

										}


										if ( nodeConst189 ) {

											let nodeConst196 = ( ( ( nodeConst80.w - ( nodeConst186 * 4.0 ) ) - 1.0 ) * 0.5 );
											nodeVar324 = ( 1.0 - nodeConst196 );

										} else {

											let nodeConst188 = ( ( ( nodeConst80.z - ( nodeConst187 * 4.0 ) ) - 1.0 ) * 0.5 );
											nodeVar324 = nodeConst188;

										}

										let nodeConst205 = ( clamp( nodeVar324, 0.0, 0.999 ) * nodeVar321 );
										let nodeConst206 = floor( nodeConst205 );

										if ( nodeConst189 ) {

											let nodeConst188 = ( ( ( nodeConst80.z - ( nodeConst187 * 4.0 ) ) - 1.0 ) * 0.5 );
											let nodeConst207 = ( nodeConst190 / nodeVar321 );
											let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
											nodeVar325 = ( ( ( nodeConst188 - 0.5 ) / nodeConst208 ) + 0.5 );

										} else {

											let nodeConst207 = ( nodeConst190 / nodeVar321 );
											let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
											let nodeConst209 = ( ( ( ( fract( nodeConst205 ) - 0.5 ) * nodeConst207 ) / nodeConst208 ) + 0.5 );
											nodeVar325 = nodeConst209;

										}


										if ( nodeConst189 ) {

											let nodeConst207 = ( nodeConst190 / nodeVar321 );
											let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
											let nodeConst209 = ( ( ( ( fract( nodeConst205 ) - 0.5 ) * nodeConst207 ) / nodeConst208 ) + 0.5 );
											nodeVar326 = ( 1.0 - nodeConst209 );

										} else {

											let nodeConst196 = ( ( ( nodeConst80.w - ( nodeConst186 * 4.0 ) ) - 1.0 ) * 0.5 );
											let nodeConst207 = ( nodeConst190 / nodeVar321 );
											let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
											nodeVar326 = ( ( ( nodeConst196 - 0.5 ) / nodeConst208 ) + 0.5 );

										}

										nodeVar319 = vec2<f32>( ( ( ( ( 4.0 - nodeVar321 ) + nodeConst206 ) + nodeVar325 ) / 4.0 ), ( 1.0 - ( ( tsl_mod_float( nodeConst187, 8.0 ) + ( 1.0 - nodeVar326 ) ) / 10.0 ) ) );

									}

									nodeVar113 = textureSample( nodeUniform6, nodeUniform6_sampler, nodeVar319 );

									if ( nodeConst185 ) {

										let nodeConst188 = ( ( ( nodeConst80.z - ( nodeConst187 * 4.0 ) ) - 1.0 ) * 0.5 );
										let nodeConst189 = ( nodeConst186 > 31.5 );

										if ( nodeConst189 ) {

											nodeVar328 = 32.0;

										} else {

											nodeVar328 = 0.0;

										}

										let nodeConst190 = max( ( ( nodeConst186 - nodeVar328 ) / 6.0 ), 1.0 );
										let nodeConst191 = ( nodeConst190 * 3.4 );
										let nodeConst192 = max( floor( ( ( nodeConst191 / 2.7 ) + 0.5 ) ), 1.0 );
										let nodeConst193 = ( clamp( nodeConst188, 0.0, 0.9999 ) * nodeConst192 );
										let nodeConst194 = ( nodeConst191 / nodeConst192 );
										let nodeConst195 = ( fract( nodeConst193 ) * nodeConst194 );
										let nodeConst202 = ( ( ( nodeConst195 - ( nodeConst194 * 0.5 ) ) / 0.5 ) + 1.0 );
										let nodeConst196 = ( ( ( nodeConst80.w - ( nodeConst186 * 4.0 ) ) - 1.0 ) * 0.5 );
										let nodeConst197 = ( nodeConst196 * 3.4 );
										let nodeConst204 = ( ( ( nodeConst197 - 1.55 ) / 0.5 ) + 0.5 );
										nodeVar327 = ( ( ( ( step( 0.0, nodeConst202 ) * step( nodeConst202, 1.999 ) ) * step( abs( ( fract( nodeConst202 ) - 0.5 ) ), 0.44 ) ) * step( 0.0, nodeConst204 ) ) * step( nodeConst204, 1.0 ) );

									} else {

										let nodeConst189 = ( nodeConst186 > 31.5 );

										if ( nodeConst189 ) {

											let nodeConst188 = ( ( ( nodeConst80.z - ( nodeConst187 * 4.0 ) ) - 1.0 ) * 0.5 );

											if ( nodeConst189 ) {

												nodeVar330 = 32.0;

											} else {

												nodeVar330 = 0.0;

											}

											let nodeConst190 = max( ( ( nodeConst186 - nodeVar330 ) / 6.0 ), 1.0 );

											if ( ( nodeConst190 < 1.45 ) ) {

												nodeVar331 = 1.0;

											} else {


												if ( ( nodeConst190 < 2.4 ) ) {

													nodeVar332 = 2.0;

												} else {

													nodeVar332 = 4.0;

												}

												nodeVar331 = nodeVar332;

											}

											let nodeConst207 = ( nodeConst190 / nodeVar331 );
											let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
											nodeVar329 = ( ( ( nodeConst188 - 0.5 ) / nodeConst208 ) + 0.5 );

										} else {


											if ( nodeConst189 ) {

												let nodeConst196 = ( ( ( nodeConst80.w - ( nodeConst186 * 4.0 ) ) - 1.0 ) * 0.5 );
												nodeVar333 = ( 1.0 - nodeConst196 );

											} else {

												let nodeConst188 = ( ( ( nodeConst80.z - ( nodeConst187 * 4.0 ) ) - 1.0 ) * 0.5 );
												nodeVar333 = nodeConst188;

											}


											if ( nodeConst189 ) {

												nodeVar335 = 32.0;

											} else {

												nodeVar335 = 0.0;

											}

											let nodeConst190 = max( ( ( nodeConst186 - nodeVar335 ) / 6.0 ), 1.0 );

											if ( ( nodeConst190 < 1.45 ) ) {

												nodeVar334 = 1.0;

											} else {


												if ( ( nodeConst190 < 2.4 ) ) {

													nodeVar336 = 2.0;

												} else {

													nodeVar336 = 4.0;

												}

												nodeVar334 = nodeVar336;

											}

											let nodeConst205 = ( clamp( nodeVar333, 0.0, 0.999 ) * nodeVar334 );
											let nodeConst207 = ( nodeConst190 / nodeVar334 );
											let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
											let nodeConst209 = ( ( ( ( fract( nodeConst205 ) - 0.5 ) * nodeConst207 ) / nodeConst208 ) + 0.5 );
											nodeVar329 = nodeConst209;

										}


										if ( nodeConst189 ) {


											if ( nodeConst189 ) {

												let nodeConst196 = ( ( ( nodeConst80.w - ( nodeConst186 * 4.0 ) ) - 1.0 ) * 0.5 );
												nodeVar338 = ( 1.0 - nodeConst196 );

											} else {

												let nodeConst188 = ( ( ( nodeConst80.z - ( nodeConst187 * 4.0 ) ) - 1.0 ) * 0.5 );
												nodeVar338 = nodeConst188;

											}


											if ( nodeConst189 ) {

												nodeVar340 = 32.0;

											} else {

												nodeVar340 = 0.0;

											}

											let nodeConst190 = max( ( ( nodeConst186 - nodeVar340 ) / 6.0 ), 1.0 );

											if ( ( nodeConst190 < 1.45 ) ) {

												nodeVar339 = 1.0;

											} else {


												if ( ( nodeConst190 < 2.4 ) ) {

													nodeVar341 = 2.0;

												} else {

													nodeVar341 = 4.0;

												}

												nodeVar339 = nodeVar341;

											}

											let nodeConst205 = ( clamp( nodeVar338, 0.0, 0.999 ) * nodeVar339 );
											let nodeConst207 = ( nodeConst190 / nodeVar339 );
											let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
											let nodeConst209 = ( ( ( ( fract( nodeConst205 ) - 0.5 ) * nodeConst207 ) / nodeConst208 ) + 0.5 );
											nodeVar337 = ( 1.0 - nodeConst209 );

										} else {

											let nodeConst196 = ( ( ( nodeConst80.w - ( nodeConst186 * 4.0 ) ) - 1.0 ) * 0.5 );

											if ( nodeConst189 ) {

												nodeVar342 = 32.0;

											} else {

												nodeVar342 = 0.0;

											}

											let nodeConst190 = max( ( ( nodeConst186 - nodeVar342 ) / 6.0 ), 1.0 );

											if ( ( nodeConst190 < 1.45 ) ) {

												nodeVar343 = 1.0;

											} else {


												if ( ( nodeConst190 < 2.4 ) ) {

													nodeVar344 = 2.0;

												} else {

													nodeVar344 = 4.0;

												}

												nodeVar343 = nodeVar344;

											}

											let nodeConst207 = ( nodeConst190 / nodeVar343 );
											let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
											nodeVar337 = ( ( ( nodeConst196 - 0.5 ) / nodeConst208 ) + 0.5 );

										}

										nodeVar327 = ( ( ( ( step( 0.0, nodeVar329 ) * step( nodeVar329, 1.0 ) ) * step( 0.0, nodeVar337 ) ) * step( nodeVar337, 1.0 ) ) * step( 0.5, nodeConst186 ) );

									}

									let nodeConst210 = ( nodeVar113.x * nodeVar327 );
									nodeVar318 = mix( vec3<f32>( 0.42, 0.36, 0.25 ), vec3<f32>( 0.16, 0.02, 0.012 ), nodeConst210 );

								} else {

									let nodeConst248 = fn5( u32( ( ( ( nodeConst187 * 3.0 ) + ( nodeConst186 * 7.0 ) ) + 40.0 ) ) );

									if ( nodeConst185 ) {

										let nodeConst188 = ( ( ( nodeConst80.z - ( nodeConst187 * 4.0 ) ) - 1.0 ) * 0.5 );
										let nodeConst189 = ( nodeConst186 > 31.5 );

										if ( nodeConst189 ) {

											nodeVar346 = 32.0;

										} else {

											nodeVar346 = 0.0;

										}

										let nodeConst190 = max( ( ( nodeConst186 - nodeVar346 ) / 6.0 ), 1.0 );
										let nodeConst191 = ( nodeConst190 * 3.4 );
										let nodeConst192 = max( floor( ( ( nodeConst191 / 2.7 ) + 0.5 ) ), 1.0 );
										let nodeConst193 = ( clamp( nodeConst188, 0.0, 0.9999 ) * nodeConst192 );
										let nodeConst198 = ( ( ( nodeConst187 * 11.0 ) + ( floor( nodeConst193 ) * 3.0 ) ) + tsl_mod_float( nodeConst187, 7.0 ) );
										let nodeConst194 = ( nodeConst191 / nodeConst192 );
										let nodeConst195 = ( fract( nodeConst193 ) * nodeConst194 );
										let nodeConst202 = ( ( ( nodeConst195 - ( nodeConst194 * 0.5 ) ) / 0.5 ) + 1.0 );
										let nodeConst203 = floor( ( fn5( u32( ( ( ( nodeConst198 * 5.0 ) + ( floor( nodeConst202 ) * 3.0 ) ) + 200.0 ) ) ) * 7.99 ) );
										let nodeConst196 = ( ( ( nodeConst80.w - ( nodeConst186 * 4.0 ) ) - 1.0 ) * 0.5 );
										let nodeConst197 = ( nodeConst196 * 3.4 );
										let nodeConst204 = ( ( ( nodeConst197 - 1.55 ) / 0.5 ) + 0.5 );
										nodeVar345 = vec2<f32>( ( ( tsl_mod_float( nodeConst203, 4.0 ) + fract( nodeConst202 ) ) / 4.0 ), ( 1.0 - ( ( ( floor( ( nodeConst203 / 4.0 ) ) + 8.0 ) + ( 1.0 - nodeConst204 ) ) / 10.0 ) ) );

									} else {

										let nodeConst189 = ( nodeConst186 > 31.5 );

										if ( nodeConst189 ) {

											nodeVar348 = 32.0;

										} else {

											nodeVar348 = 0.0;

										}

										let nodeConst190 = max( ( ( nodeConst186 - nodeVar348 ) / 6.0 ), 1.0 );

										if ( ( nodeConst190 < 1.45 ) ) {

											nodeVar347 = 1.0;

										} else {


											if ( ( nodeConst190 < 2.4 ) ) {

												nodeVar349 = 2.0;

											} else {

												nodeVar349 = 4.0;

											}

											nodeVar347 = nodeVar349;

										}


										if ( nodeConst189 ) {

											let nodeConst196 = ( ( ( nodeConst80.w - ( nodeConst186 * 4.0 ) ) - 1.0 ) * 0.5 );
											nodeVar350 = ( 1.0 - nodeConst196 );

										} else {

											let nodeConst188 = ( ( ( nodeConst80.z - ( nodeConst187 * 4.0 ) ) - 1.0 ) * 0.5 );
											nodeVar350 = nodeConst188;

										}

										let nodeConst205 = ( clamp( nodeVar350, 0.0, 0.999 ) * nodeVar347 );
										let nodeConst206 = floor( nodeConst205 );

										if ( nodeConst189 ) {

											let nodeConst188 = ( ( ( nodeConst80.z - ( nodeConst187 * 4.0 ) ) - 1.0 ) * 0.5 );
											let nodeConst207 = ( nodeConst190 / nodeVar347 );
											let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
											nodeVar351 = ( ( ( nodeConst188 - 0.5 ) / nodeConst208 ) + 0.5 );

										} else {

											let nodeConst207 = ( nodeConst190 / nodeVar347 );
											let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
											let nodeConst209 = ( ( ( ( fract( nodeConst205 ) - 0.5 ) * nodeConst207 ) / nodeConst208 ) + 0.5 );
											nodeVar351 = nodeConst209;

										}


										if ( nodeConst189 ) {

											let nodeConst207 = ( nodeConst190 / nodeVar347 );
											let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
											let nodeConst209 = ( ( ( ( fract( nodeConst205 ) - 0.5 ) * nodeConst207 ) / nodeConst208 ) + 0.5 );
											nodeVar352 = ( 1.0 - nodeConst209 );

										} else {

											let nodeConst196 = ( ( ( nodeConst80.w - ( nodeConst186 * 4.0 ) ) - 1.0 ) * 0.5 );
											let nodeConst207 = ( nodeConst190 / nodeVar347 );
											let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
											nodeVar352 = ( ( ( nodeConst196 - 0.5 ) / nodeConst208 ) + 0.5 );

										}

										nodeVar345 = vec2<f32>( ( ( ( ( 4.0 - nodeVar347 ) + nodeConst206 ) + nodeVar351 ) / 4.0 ), ( 1.0 - ( ( tsl_mod_float( nodeConst187, 8.0 ) + ( 1.0 - nodeVar352 ) ) / 10.0 ) ) );

									}

									nodeVar113 = textureSample( nodeUniform6, nodeUniform6_sampler, nodeVar345 );

									if ( nodeConst185 ) {

										let nodeConst188 = ( ( ( nodeConst80.z - ( nodeConst187 * 4.0 ) ) - 1.0 ) * 0.5 );
										let nodeConst189 = ( nodeConst186 > 31.5 );

										if ( nodeConst189 ) {

											nodeVar354 = 32.0;

										} else {

											nodeVar354 = 0.0;

										}

										let nodeConst190 = max( ( ( nodeConst186 - nodeVar354 ) / 6.0 ), 1.0 );
										let nodeConst191 = ( nodeConst190 * 3.4 );
										let nodeConst192 = max( floor( ( ( nodeConst191 / 2.7 ) + 0.5 ) ), 1.0 );
										let nodeConst193 = ( clamp( nodeConst188, 0.0, 0.9999 ) * nodeConst192 );
										let nodeConst194 = ( nodeConst191 / nodeConst192 );
										let nodeConst195 = ( fract( nodeConst193 ) * nodeConst194 );
										let nodeConst202 = ( ( ( nodeConst195 - ( nodeConst194 * 0.5 ) ) / 0.5 ) + 1.0 );
										let nodeConst196 = ( ( ( nodeConst80.w - ( nodeConst186 * 4.0 ) ) - 1.0 ) * 0.5 );
										let nodeConst197 = ( nodeConst196 * 3.4 );
										let nodeConst204 = ( ( ( nodeConst197 - 1.55 ) / 0.5 ) + 0.5 );
										nodeVar353 = ( ( ( ( step( 0.0, nodeConst202 ) * step( nodeConst202, 1.999 ) ) * step( abs( ( fract( nodeConst202 ) - 0.5 ) ), 0.44 ) ) * step( 0.0, nodeConst204 ) ) * step( nodeConst204, 1.0 ) );

									} else {

										let nodeConst189 = ( nodeConst186 > 31.5 );

										if ( nodeConst189 ) {

											let nodeConst188 = ( ( ( nodeConst80.z - ( nodeConst187 * 4.0 ) ) - 1.0 ) * 0.5 );

											if ( nodeConst189 ) {

												nodeVar356 = 32.0;

											} else {

												nodeVar356 = 0.0;

											}

											let nodeConst190 = max( ( ( nodeConst186 - nodeVar356 ) / 6.0 ), 1.0 );

											if ( ( nodeConst190 < 1.45 ) ) {

												nodeVar357 = 1.0;

											} else {


												if ( ( nodeConst190 < 2.4 ) ) {

													nodeVar358 = 2.0;

												} else {

													nodeVar358 = 4.0;

												}

												nodeVar357 = nodeVar358;

											}

											let nodeConst207 = ( nodeConst190 / nodeVar357 );
											let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
											nodeVar355 = ( ( ( nodeConst188 - 0.5 ) / nodeConst208 ) + 0.5 );

										} else {


											if ( nodeConst189 ) {

												let nodeConst196 = ( ( ( nodeConst80.w - ( nodeConst186 * 4.0 ) ) - 1.0 ) * 0.5 );
												nodeVar359 = ( 1.0 - nodeConst196 );

											} else {

												let nodeConst188 = ( ( ( nodeConst80.z - ( nodeConst187 * 4.0 ) ) - 1.0 ) * 0.5 );
												nodeVar359 = nodeConst188;

											}


											if ( nodeConst189 ) {

												nodeVar361 = 32.0;

											} else {

												nodeVar361 = 0.0;

											}

											let nodeConst190 = max( ( ( nodeConst186 - nodeVar361 ) / 6.0 ), 1.0 );

											if ( ( nodeConst190 < 1.45 ) ) {

												nodeVar360 = 1.0;

											} else {


												if ( ( nodeConst190 < 2.4 ) ) {

													nodeVar362 = 2.0;

												} else {

													nodeVar362 = 4.0;

												}

												nodeVar360 = nodeVar362;

											}

											let nodeConst205 = ( clamp( nodeVar359, 0.0, 0.999 ) * nodeVar360 );
											let nodeConst207 = ( nodeConst190 / nodeVar360 );
											let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
											let nodeConst209 = ( ( ( ( fract( nodeConst205 ) - 0.5 ) * nodeConst207 ) / nodeConst208 ) + 0.5 );
											nodeVar355 = nodeConst209;

										}


										if ( nodeConst189 ) {


											if ( nodeConst189 ) {

												let nodeConst196 = ( ( ( nodeConst80.w - ( nodeConst186 * 4.0 ) ) - 1.0 ) * 0.5 );
												nodeVar364 = ( 1.0 - nodeConst196 );

											} else {

												let nodeConst188 = ( ( ( nodeConst80.z - ( nodeConst187 * 4.0 ) ) - 1.0 ) * 0.5 );
												nodeVar364 = nodeConst188;

											}


											if ( nodeConst189 ) {

												nodeVar366 = 32.0;

											} else {

												nodeVar366 = 0.0;

											}

											let nodeConst190 = max( ( ( nodeConst186 - nodeVar366 ) / 6.0 ), 1.0 );

											if ( ( nodeConst190 < 1.45 ) ) {

												nodeVar365 = 1.0;

											} else {


												if ( ( nodeConst190 < 2.4 ) ) {

													nodeVar367 = 2.0;

												} else {

													nodeVar367 = 4.0;

												}

												nodeVar365 = nodeVar367;

											}

											let nodeConst205 = ( clamp( nodeVar364, 0.0, 0.999 ) * nodeVar365 );
											let nodeConst207 = ( nodeConst190 / nodeVar365 );
											let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
											let nodeConst209 = ( ( ( ( fract( nodeConst205 ) - 0.5 ) * nodeConst207 ) / nodeConst208 ) + 0.5 );
											nodeVar363 = ( 1.0 - nodeConst209 );

										} else {

											let nodeConst196 = ( ( ( nodeConst80.w - ( nodeConst186 * 4.0 ) ) - 1.0 ) * 0.5 );

											if ( nodeConst189 ) {

												nodeVar368 = 32.0;

											} else {

												nodeVar368 = 0.0;

											}

											let nodeConst190 = max( ( ( nodeConst186 - nodeVar368 ) / 6.0 ), 1.0 );

											if ( ( nodeConst190 < 1.45 ) ) {

												nodeVar369 = 1.0;

											} else {


												if ( ( nodeConst190 < 2.4 ) ) {

													nodeVar370 = 2.0;

												} else {

													nodeVar370 = 4.0;

												}

												nodeVar369 = nodeVar370;

											}

											let nodeConst207 = ( nodeConst190 / nodeVar369 );
											let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
											nodeVar363 = ( ( ( nodeConst196 - 0.5 ) / nodeConst208 ) + 0.5 );

										}

										nodeVar353 = ( ( ( ( step( 0.0, nodeVar355 ) * step( nodeVar355, 1.0 ) ) * step( 0.0, nodeVar363 ) ) * step( nodeVar363, 1.0 ) ) * step( 0.5, nodeConst186 ) );

									}

									let nodeConst210 = ( nodeVar113.x * nodeVar353 );
									nodeVar318 = mix( mix( ( mix( nodeUniform5.value[ i32( floor( ( nodeConst80.y + 0.5 ) ) ) ].xyz, vec3<f32>( dot( nodeUniform5.value[ i32( floor( ( nodeConst80.y + 0.5 ) ) ) ].xyz, vec3<f32>( 0.2126, 0.7152, 0.0722 ) ) ), 0.55 ) * vec3<f32>( 0.22 ) ), vec3<f32>( 0.055, 0.035, 0.025 ), fn5( u32( ( nodeConst187 + 300.0 ) ) ) ), mix( vec3<f32>( 0.5, 0.42, 0.28 ), vec3<f32>( 0.42, 0.2, 0.07 ), step( 0.5, nodeConst248 ) ), nodeConst210 );

								}

								nodeVar288 = nodeVar318;

							}

							let nodeConst188 = ( ( ( nodeConst80.z - ( nodeConst187 * 4.0 ) ) - 1.0 ) * 0.5 );
							let nodeConst196 = ( ( ( nodeConst80.w - ( nodeConst186 * 4.0 ) ) - 1.0 ) * 0.5 );
							let nodeConst250 = ( min( max( ( ( max( abs( ( nodeConst188 - 0.5 ) ), abs( ( nodeConst196 - 0.5 ) ) ) - 0.46 ) * 25.0 ), 0.0 ), 1.0 ) * step( 0.5, nodeConst186 ) );
							nodeVar287 = mix( nodeVar288, vec3<f32>( 0.05, 0.045, 0.04 ), ( nodeConst250 * 0.8 ) );

						} else {

							normalWorldGeometry = normalize( v_normalWorldGeometry );
							let nodeConst5 = abs( normalWorldGeometry );
							let nodeConst6 = ( nodeConst5.y > 0.6 );

							if ( ( ( nodeConst3 == 27.0 ) && ( ! nodeConst6 ) ) ) {

								let nodeConst80 = ( nodeVarying9 * vec4<f32>( 255.0 ) );

								if ( ( nodeConst5.x > nodeConst5.z ) ) {

									nodeVar372 = v_positionWorld.z;

								} else {

									nodeVar372 = v_positionWorld.x;

								}

								let nodeConst251 = ( nodeVar372 / 1.5 );
								let nodeConst252 = fwidth( nodeConst251 );
								nodeVar371 = ( nodeUniform5.value[ i32( floor( ( nodeConst80.y + 0.5 ) ) ) ].xyz * vec3<f32>( ( 1.0 - ( ( ( 1.0 - smoothstep( ( 0.08 * 0.5 ), ( nodeConst252 + 0.04 ), abs( ( fract( ( nodeConst251 - 0.5 ) ) - 0.5 ) ) ) ) * ( 1.0 - smoothstep( 0.12, 0.5, nodeConst252 ) ) ) * 0.45 ) ) ) );

							} else {


								if ( ( ( nodeConst3 == 29.0 ) && nodeConst6 ) ) {

									let nodeConst80 = ( nodeVarying9 * vec4<f32>( 255.0 ) );
									nodeVar373 = ( nodeUniform5.value[ i32( floor( ( nodeConst80.y + 0.5 ) ) ) ].xyz * vec3<f32>( 0.16 ) );

								} else {


									if ( ( ( nodeConst3 == 25.0 ) && ( ! nodeConst6 ) ) ) {

										let nodeConst80 = ( nodeVarying9 * vec4<f32>( 255.0 ) );
										let nodeConst253 = smoothstep( 40.0, 220.0, length( ( v_positionWorld - render.cameraPosition ) ) );

										if ( ( nodeConst5.x > nodeConst5.z ) ) {

											nodeVar375 = v_positionWorld.z;

										} else {

											nodeVar375 = v_positionWorld.x;

										}

										let nodeConst81 = floor( ( nodeConst80.w + 0.5 ) );
										let nodeConst254 = ( nodeVar375 / 1.6 );
										let nodeConst255 = fwidth( nodeConst254 );
										let nodeConst256 = ( step( 0.1, fract( ( v_positionWorld.y / 3.8 ) ) ) * ( 1.0 - ( ( 1.0 - smoothstep( ( 0.08 * 0.5 ), ( nodeConst255 + 0.04 ), abs( ( fract( ( nodeConst254 - 0.5 ) ) - 0.5 ) ) ) ) * ( 1.0 - smoothstep( 0.12, 0.5, nodeConst255 ) ) ) ) );
										nodeVar374 = mix( ( nodeUniform5.value[ i32( floor( ( nodeConst80.y + 0.5 ) ) ) ].xyz * vec3<f32>( ( 1.0 - ( nodeConst253 * 0.55 ) ) ) ), mix( vec3<f32>( 0.026, 0.034, 0.044 ), vec3<f32>( 0.13, 0.125, 0.16 ), ( smoothstep( 0.35, 1.0, fract( ( v_positionWorld.y / 3.8 ) ) ) * ( ( fn5( u32( ( ( ( floor( ( nodeVar375 / 1.6 ) ) + ( floor( ( v_positionWorld.y / 3.8 ) ) * 131.0 ) ) + ( nodeConst81 * 17.0 ) ) + 500.0 ) ) ) * 0.8 ) + 0.2 ) ) ), ( mix( nodeConst256, 0.95, ( nodeConst253 * 0.6 ) ) * 0.88 ) );

									} else {


										if ( ( ( nodeConst3 == 19.0 ) && ( normalWorldGeometry.y > 0.6 ) ) ) {

											let nodeConst80 = ( nodeVarying9 * vec4<f32>( 255.0 ) );
											let nodeConst257 = floor( ( v_positionWorld.xz.x / 0.92 ) );
											let nodeConst258 = ( ( v_positionWorld.xz.y / 2.6 ) + ( fn5( u32( ( nodeConst257 + 5100.0 ) ) ) * 0.7 ) );
											let nodeConst259 = fn5( u32( ( ( ( floor( nodeConst258 ) * 29.0 ) + ( nodeConst257 * 131.0 ) ) + 6400.0 ) ) );
											let nodeConst260 = fract( ( nodeConst259 * 57.0 ) );
											let nodeConst261 = ( fwidth( v_positionWorld.xz.x ) + fwidth( v_positionWorld.xz.y ) );
											let nodeConst262 = smoothstep( 0.7, 0.15, nodeConst261 );

											if ( nodeConst6 ) {

												nodeVar377 = v_positionWorld.xz;

											} else {


												if ( ( nodeConst5.x > nodeConst5.z ) ) {

													nodeVar378 = v_positionWorld.z;

												} else {

													nodeVar378 = v_positionWorld.x;

												}

												nodeVar377 = vec2<f32>( nodeVar378, v_positionWorld.y );

											}

											let nodeConst7 = vec2<f32>( ( ( nodeVar377.x * 0.81 ) - ( nodeVar377.y * 0.59 ) ), ( ( nodeVar377.x * 0.59 ) + ( nodeVar377.y * 0.81 ) ) );
											nodeVar8 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 0.37 ) ) + vec2<f32>( 0.53, 0.29 ) ) );
											nodeVar3 = textureSample( nodeUniform0, nodeUniform0_sampler, ( nodeConst7 * vec2<f32>( 0.021 ) ) );
											nodeVar4 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 0.13 ) ) + vec2<f32>( 0.31, 0.17 ) ) );
											let nodeConst9 = smoothstep( 45.0, 6.0, length( ( v_positionWorld - render.cameraPosition ) ) );
											nodeVar9 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 1.9 ) ) + vec2<f32>( 0.17, 0.71 ) ) );
											let nodeConst10 = smoothstep( 18.0, 4.0, length( ( v_positionWorld - render.cameraPosition ) ) );
											let nodeConst11 = smoothstep( 0.4, 0.68, ( ( ( nodeVar3.x * 0.6 ) + ( nodeVar4.x * 0.4 ) ) + ( ( ( ( nodeVar8.y - 0.5 ) * nodeConst9 ) + ( ( nodeVar9.x - 0.5 ) * nodeConst10 ) ) * 0.2 ) ) );
											let nodeConst263 = ( fract( nodeConst258 ) * 2.6 );
											nodeVar376 = mix( ( mix( ( mix( nodeUniform5.value[ i32( floor( ( nodeConst80.y + 0.5 ) ) ) ].xyz, mix( mix( vec3<f32>( 0.12, 0.2, 0.19 ), vec3<f32>( 0.25, 0.09, 0.05 ), step( 0.92, nodeConst260 ) ), vec3<f32>( 0.3, 0.3, 0.29 ), step( 0.96, nodeConst260 ) ), ( ( step( 0.89, nodeConst260 ) * nodeConst262 ) * 0.8 ) ) * vec3<f32>( mix( 1.0, ( ( nodeConst259 * 0.5 ) + 0.74 ), nodeConst262 ) ) ), mix( vec3<f32>( 0.13, 0.05, 0.022 ), vec3<f32>( 0.24, 0.105, 0.045 ), nodeVar8.x ), ( smoothstep( 0.52, 0.78, ( ( ( ( nodeConst11 * 0.55 ) + ( ( smoothstep( 0.9, 0.0, nodeConst263 ) * nodeConst262 ) * 0.28 ) ) + ( ( ( nodeVar8.x - 0.5 ) * nodeConst9 ) * 0.5 ) ) + ( ( nodeConst259 * 0.2 ) * nodeConst262 ) ) ) * 0.75 ) ) * vec3<f32>( ( ( ( cos( ( v_positionWorld.xz.x * 54.63639397547466 ) ) * smoothstep( 0.05, 0.012, nodeConst261 ) ) * 0.16 ) + 1.0 ) ) ), vec3<f32>( 0.03, 0.024, 0.02 ), ( ( max( smoothstep( ( ( nodeConst261 * 0.7 ) + 0.03 ), 0.012, nodeConst263 ), smoothstep( ( 0.448 - ( nodeConst261 * 0.7 ) ), 0.455, ( abs( ( fract( ( v_positionWorld.xz.x / 0.92 ) ) - 0.5 ) ) * 0.92 ) ) ) * nodeConst262 ) * 0.7 ) );

										} else {


											if ( ( ( nodeConst3 == 19.0 ) || ( nodeConst3 == 38.0 ) ) ) {

												let nodeConst80 = ( nodeVarying9 * vec4<f32>( 255.0 ) );

												if ( nodeConst6 ) {

													nodeVar380 = v_positionWorld.x;

												} else {


													if ( ( nodeConst5.x > nodeConst5.z ) ) {

														nodeVar381 = v_positionWorld.z;

													} else {

														nodeVar381 = v_positionWorld.x;

													}

													nodeVar380 = nodeVar381;

												}

												let nodeConst264 = ( nodeVar380 / 0.5 );
												let nodeConst265 = fwidth( nodeConst264 );
												nodeVar379 = ( nodeUniform5.value[ i32( floor( ( nodeConst80.y + 0.5 ) ) ) ].xyz * vec3<f32>( ( 1.0 - ( ( ( 1.0 - smoothstep( ( 0.3 * 0.5 ), ( nodeConst265 + 0.15 ), abs( ( fract( ( nodeConst264 - 0.5 ) ) - 0.5 ) ) ) ) * ( 1.0 - smoothstep( 0.12, 0.5, nodeConst265 ) ) ) * 0.2 ) ) ) );

											} else {


												if ( ( ( nodeConst3 == 18.0 ) && ( normalWorldGeometry.y > 0.6 ) ) ) {

													let nodeConst80 = ( nodeVarying9 * vec4<f32>( 255.0 ) );
													let nodeConst65 = floor( ( v_positionWorld.xz.y / 0.74 ) );
													let nodeConst66 = vec2<f32>( ( ( v_positionWorld.xz.x / 1.16 ) + ( fn5( u32( ( nodeConst65 + 3100.0 ) ) ) * 0.8 ) ), ( v_positionWorld.xz.y / 0.74 ) );
													let nodeConst67 = fn5( u32( ( ( ( floor( nodeConst66.x ) * 13.0 ) + ( nodeConst65 * 173.0 ) ) + 7700.0 ) ) );
													let nodeConst68 = ( fwidth( v_positionWorld.xz.x ) + fwidth( v_positionWorld.xz.y ) );
													let nodeConst69 = smoothstep( 0.55, 0.12, nodeConst68 );
													let nodeConst70 = mix( 0.5, nodeConst67, nodeConst69 );

													if ( nodeConst6 ) {

														nodeVar383 = v_positionWorld.xz;

													} else {


														if ( ( nodeConst5.x > nodeConst5.z ) ) {

															nodeVar384 = v_positionWorld.z;

														} else {

															nodeVar384 = v_positionWorld.x;

														}

														nodeVar383 = vec2<f32>( nodeVar384, v_positionWorld.y );

													}

													let nodeConst7 = vec2<f32>( ( ( nodeVar383.x * 0.81 ) - ( nodeVar383.y * 0.59 ) ), ( ( nodeVar383.x * 0.59 ) + ( nodeVar383.y * 0.81 ) ) );
													nodeVar8 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 0.37 ) ) + vec2<f32>( 0.53, 0.29 ) ) );
													let nodeConst9 = smoothstep( 45.0, 6.0, length( ( v_positionWorld - render.cameraPosition ) ) );
													let nodeConst76 = fract( ( nodeConst67 * 71.0 ) );
													let nodeConst71 = ( fract( nodeConst66 ) - vec2<f32>( 0.5 ) );
													let nodeConst72 = ( ( 0.028 + ( nodeVar8.x * 0.03 ) ) * 1.0 );
													let nodeConst73 = max( ( ( abs( nodeConst71.x ) * 1.16 ) - ( 0.58 - nodeConst72 ) ), ( ( abs( nodeConst71.y ) * 0.74 ) - ( 0.37 - nodeConst72 ) ) );
													let nodeConst74 = ( smoothstep( ( ( nodeConst68 * -0.7 ) - 0.006 ), ( ( nodeConst68 * 0.7 ) + 0.006 ), nodeConst73 ) * nodeConst69 );
													let nodeConst75 = ( ( smoothstep( -0.05, -0.012, nodeConst73 ) * ( 1.0 - nodeConst74 ) ) * nodeConst9 );
													nodeVar4 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 0.13 ) ) + vec2<f32>( 0.31, 0.17 ) ) );
													nodeVar382 = mix( ( ( ( nodeUniform5.value[ i32( floor( ( nodeConst80.y + 0.5 ) ) ) ].xyz * vec3<f32>( ( ( ( nodeConst70 * 0.36 ) + 0.8 ) * mix( 1.0, ( ( nodeVar8.x * 0.5 ) + 0.75 ), nodeConst9 ) ) ) ) * mix( vec3<f32>( 1.0, 1.0, 1.0 ), vec3<f32>( 1.12, 1.06, 0.96 ), ( step( 0.88, nodeConst76 ) * nodeConst69 ) ) ) * vec3<f32>( ( ( nodeConst75 * 0.22 ) + 1.0 ) ) ), ( nodeUniform5.value[ i32( floor( ( nodeConst80.y + 0.5 ) ) ) ].xyz * vec3<f32>( 0.36, 0.37, 0.31 ) ), max( ( nodeConst74 * 0.9 ), ( ( ( ( smoothstep( 0.03, 0.0, abs( ( ( ( nodeVar4.y * 0.6 ) + ( nodeVar8.y * 0.4 ) ) - 0.5 ) ) ) * step( nodeConst76, 0.22 ) ) * nodeConst69 ) * nodeConst9 ) * 0.7 ) ) );

												} else {


													if ( ( nodeConst3 == 16.0 ) ) {

														let nodeConst80 = ( nodeVarying9 * vec4<f32>( 255.0 ) );

														if ( nodeConst6 ) {

															nodeVar386 = v_positionWorld.xz;

														} else {


															if ( ( nodeConst5.x > nodeConst5.z ) ) {

																nodeVar387 = v_positionWorld.z;

															} else {

																nodeVar387 = v_positionWorld.x;

															}

															nodeVar386 = vec2<f32>( nodeVar387, v_positionWorld.y );

														}

														let nodeConst266 = floor( ( nodeVar386.y / 1.2 ) );
														let nodeConst267 = vec2<f32>( ( ( nodeVar386.x / 2.4 ) + ( tsl_mod_float( nodeConst266, 2.0 ) * 0.5 ) ), ( nodeVar386.y / 1.2 ) );
														let nodeConst81 = floor( ( nodeConst80.w + 0.5 ) );
														let nodeConst268 = fn5( u32( ( ( ( ( floor( nodeConst267.x ) * 7.0 ) + ( nodeConst266 * 113.0 ) ) + nodeConst81 ) + 8200.0 ) ) );

														if ( nodeConst6 ) {

															nodeVar388 = 17.0;

														} else {

															nodeVar388 = 0.0;

														}

														let nodeConst269 = fn5( u32( ( ( ( ( floor( ( nodeVar386.y / 3.6 ) ) * 31.0 ) + nodeConst81 ) + ( floor( ( nodeVar386.x / 9.6 ) ) * nodeVar388 ) ) + 8800.0 ) ) );
														let nodeConst270 = fract( ( fn5( u32( ( ( nodeConst81 * 19.0 ) + 6100.0 ) ) ) * 5.0 ) );

														if ( ( ( nodeConst270 * 3.0 ) > 2.0 ) ) {

															nodeVar389 = vec3<f32>( 0.42, 0.33, 0.15 );

														} else {


															if ( ( ( nodeConst270 * 3.0 ) > 1.0 ) ) {

																nodeVar390 = vec3<f32>( 0.2, 0.36, 0.3 );

															} else {

																nodeVar390 = vec3<f32>( 0.4, 0.15, 0.09 );

															}

															nodeVar389 = nodeVar390;

														}


														if ( nodeConst6 ) {

															nodeVar391 = 0.0;

														} else {

															nodeVar391 = 1.0;

														}

														let nodeConst9 = smoothstep( 45.0, 6.0, length( ( v_positionWorld - render.cameraPosition ) ) );
														let nodeConst7 = vec2<f32>( ( ( nodeVar386.x * 0.81 ) - ( nodeVar386.y * 0.59 ) ), ( ( nodeVar386.x * 0.59 ) + ( nodeVar386.y * 0.81 ) ) );
														nodeVar3 = textureSample( nodeUniform0, nodeUniform0_sampler, ( nodeConst7 * vec2<f32>( 0.021 ) ) );
														nodeVar4 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 0.13 ) ) + vec2<f32>( 0.31, 0.17 ) ) );
														nodeVar8 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 0.37 ) ) + vec2<f32>( 0.53, 0.29 ) ) );
														nodeVar9 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 1.9 ) ) + vec2<f32>( 0.17, 0.71 ) ) );
														let nodeConst10 = smoothstep( 18.0, 4.0, length( ( v_positionWorld - render.cameraPosition ) ) );
														let nodeConst109 = smoothstep( mix( 0.5, 0.545, nodeConst9 ), mix( 0.6, 0.555, nodeConst9 ), ( ( ( nodeVar3.y * 0.7 ) + ( nodeVar4.y * 0.3 ) ) + ( ( ( ( nodeVar8.x - 0.5 ) * nodeConst9 ) + ( ( ( nodeVar9.x - 0.5 ) * nodeConst10 ) * 0.8 ) ) * 0.16 ) ) );
														let nodeConst11 = smoothstep( 0.4, 0.68, ( ( ( nodeVar3.x * 0.6 ) + ( nodeVar4.x * 0.4 ) ) + ( ( ( ( nodeVar8.y - 0.5 ) * nodeConst9 ) + ( ( nodeVar9.x - 0.5 ) * nodeConst10 ) ) * 0.2 ) ) );
														let nodeConst271 = ( ( ( ( ( step( 0.62, fract( ( fn5( u32( ( ( nodeConst81 * 19.0 ) + 6100.0 ) ) ) * 11.0 ) ) ) * smoothstep( 120.0, 300.0, v_positionWorld.y ) ) * nodeVar391 ) * ( 1.0 - nodeConst109 ) ) * ( 1.0 - ( nodeConst11 * 0.5 ) ) ) * 0.6 );
														let nodeConst272 = fwidth( nodeConst267.x );
														let nodeConst273 = fwidth( nodeConst267.y );
														let nodeConst274 = ( 1.0 - ( nodeConst271 / 0.6 ) );

														if ( nodeConst6 ) {

															nodeVar392 = 0.0;

														} else {

															nodeVar392 = smoothstep( 0.45, 0.7, ( fwidth( v_positionWorld.y ) / max( fwidth( nodeVarying7 ), 0.000001 ) ) );

														}

														let nodeConst275 = ( fract( nodeConst267 ) - vec2<f32>( 0.5 ) );
														let nodeConst276 = fwidth( nodeConst267.x );
														let nodeConst277 = ( abs( nodeConst275.x ) * 2.4 );

														if ( nodeConst6 ) {

															nodeVar393 = 0.0;

														} else {

															nodeVar393 = 1.0;

														}

														nodeVar385 = mix( mix( ( ( mix( ( nodeUniform5.value[ i32( floor( ( nodeConst80.y + 0.5 ) ) ) ].xyz * vec3<f32>( ( ( ( nodeConst268 * 0.16 ) + ( nodeConst269 * 0.3 ) ) + 0.78 ) ) ), ( nodeVar389 * vec3<f32>( ( ( nodeConst269 * 0.3 ) + 0.85 ) ) ), nodeConst271 ) * vec3<f32>( ( 1.0 - ( ( ( max( mix( ( 1.0 - smoothstep( 0.006, ( nodeConst272 + 0.006 ), abs( ( fract( nodeConst267.x ) - 0.5 ) ) ) ), 0.012, smoothstep( 0.25, 0.8, nodeConst272 ) ), mix( ( 1.0 - smoothstep( 0.012, ( nodeConst273 + 0.012 ), abs( ( fract( nodeConst267.y ) - 0.5 ) ) ) ), 0.024, smoothstep( 0.25, 0.8, nodeConst273 ) ) ) * 0.34 ) * nodeConst274 ) * nodeVar392 ) ) ) ) * vec3<f32>( ( 1.0 - ( ( ( ( smoothstep( 0.055, 0.035, length( vec2<f32>( ( ( abs( nodeConst275.x ) - 0.32 ) * 2.4 ), ( ( abs( nodeConst275.y ) - 0.27 ) * 1.2 ) ) ) ) * smoothstep( 0.06, 0.015, nodeConst276 ) ) * 0.6 ) * nodeConst274 ) * nodeVar392 ) ) ) ), vec3<f32>( 0.2, 0.085, 0.035 ), ( ( ( ( ( ( ( smoothstep( ( 0.755 - 0.02 ), ( 0.755 + 0.02 ), nodeConst277 ) * ( 1.0 - smoothstep( ( 0.78 - 0.02 ), ( 0.78 + 0.02 ), nodeConst277 ) ) ) * step( 0.62, nodeConst268 ) ) * smoothstep( 0.06, 0.015, nodeConst276 ) ) * nodeVar393 ) * nodeConst274 ) * nodeVar392 ) * ( ( nodeConst10 * 0.15 ) + 0.4 ) ) ), mix( ( nodeUniform5.value[ i32( floor( ( nodeConst80.y + 0.5 ) ) ) ].xyz * vec3<f32>( ( ( nodeConst11 * -0.35 ) + 1.02 ) ) ), mix( vec3<f32>( 0.1, 0.035, 0.018 ), vec3<f32>( 0.24, 0.1, 0.045 ), nodeConst11 ), ( smoothstep( 0.35, 0.75, ( ( nodeConst109 * 0.75 ) + ( nodeConst11 * 0.45 ) ) ) * ( ( nodeConst10 * 0.25 ) + 0.6 ) ) ), step( 1.6, ( nodeUniform5.value[ i32( floor( ( nodeConst80.y + 0.5 ) ) ) ].xyz.x / max( nodeUniform5.value[ i32( floor( ( nodeConst80.y + 0.5 ) ) ) ].xyz.y, 0.001 ) ) ) );

													} else {

														let nodeConst80 = ( nodeVarying9 * vec4<f32>( 255.0 ) );
														nodeVar385 = nodeUniform5.value[ i32( floor( ( nodeConst80.y + 0.5 ) ) ) ].xyz;

													}

													nodeVar382 = nodeVar385;

												}

												nodeVar379 = nodeVar382;

											}

											nodeVar376 = nodeVar379;

										}

										nodeVar374 = nodeVar376;

									}

									nodeVar373 = nodeVar374;

								}

								nodeVar371 = nodeVar373;

							}

							nodeVar287 = nodeVar371;

						}

						nodeVar248 = nodeVar287;

					}

					normalWorldGeometry = normalize( v_normalWorldGeometry );
					let nodeConst5 = abs( normalWorldGeometry );
					let nodeConst6 = ( nodeConst5.y > 0.6 );

					if ( nodeConst6 ) {

						nodeVar394 = v_positionWorld.xz;

					} else {


						if ( ( nodeConst5.x > nodeConst5.z ) ) {

							nodeVar395 = v_positionWorld.z;

						} else {

							nodeVar395 = v_positionWorld.x;

						}

						nodeVar394 = vec2<f32>( nodeVar395, v_positionWorld.y );

					}

					let nodeConst7 = vec2<f32>( ( ( nodeVar394.x * 0.81 ) - ( nodeVar394.y * 0.59 ) ), ( ( nodeVar394.x * 0.59 ) + ( nodeVar394.y * 0.81 ) ) );
					nodeVar4 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 0.13 ) ) + vec2<f32>( 0.31, 0.17 ) ) );

					if ( ( ( nodeConst3 == 19.0 ) || ( nodeConst3 == 38.0 ) ) ) {

						let nodeConst9 = smoothstep( 45.0, 6.0, length( ( v_positionWorld - render.cameraPosition ) ) );
						nodeVar3 = textureSample( nodeUniform0, nodeUniform0_sampler, ( nodeConst7 * vec2<f32>( 0.021 ) ) );
						nodeVar8 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 0.37 ) ) + vec2<f32>( 0.53, 0.29 ) ) );
						nodeVar9 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 1.9 ) ) + vec2<f32>( 0.17, 0.71 ) ) );
						let nodeConst10 = smoothstep( 18.0, 4.0, length( ( v_positionWorld - render.cameraPosition ) ) );
						let nodeConst109 = smoothstep( mix( 0.5, 0.545, nodeConst9 ), mix( 0.6, 0.555, nodeConst9 ), ( ( ( nodeVar3.y * 0.7 ) + ( nodeVar4.y * 0.3 ) ) + ( ( ( ( nodeVar8.x - 0.5 ) * nodeConst9 ) + ( ( ( nodeVar9.x - 0.5 ) * nodeConst10 ) * 0.8 ) ) * 0.16 ) ) );

						if ( ( nodeConst5.x > nodeConst5.z ) ) {

							nodeVar397 = v_positionWorld.z;

						} else {

							nodeVar397 = v_positionWorld.x;

						}

						nodeVar6 = textureSample( nodeUniform0, nodeUniform0_sampler, vec2<f32>( ( ( nodeVar397 * 0.053 ) + ( nodeVar4.y * 0.012 ) ), ( v_positionWorld.y * 0.011 ) ) );

						if ( nodeConst6 ) {

							nodeVar398 = 0.0;

						} else {

							nodeVar398 = 1.0;

						}

						let nodeConst8 = ( ( smoothstep( 0.5, 0.85, nodeVar6.z ) * smoothstep( 0.42, 0.62, mix( nodeVar3.y, nodeVar4.x, 0.45 ) ) ) * nodeVar398 );
						nodeVar396 = ( ( nodeConst109 * 0.45 ) + ( nodeConst8 * 0.3 ) );

					} else {

						nodeVar396 = 0.0;

					}

					nodeVar3 = textureSample( nodeUniform0, nodeUniform0_sampler, ( nodeConst7 * vec2<f32>( 0.021 ) ) );
					nodeVar8 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 0.37 ) ) + vec2<f32>( 0.53, 0.29 ) ) );
					let nodeConst9 = smoothstep( 45.0, 6.0, length( ( v_positionWorld - render.cameraPosition ) ) );
					nodeVar9 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 1.9 ) ) + vec2<f32>( 0.17, 0.71 ) ) );
					let nodeConst10 = smoothstep( 18.0, 4.0, length( ( v_positionWorld - render.cameraPosition ) ) );
					let nodeConst11 = smoothstep( 0.4, 0.68, ( ( ( nodeVar3.x * 0.6 ) + ( nodeVar4.x * 0.4 ) ) + ( ( ( ( nodeVar8.y - 0.5 ) * nodeConst9 ) + ( ( nodeVar9.x - 0.5 ) * nodeConst10 ) ) * 0.2 ) ) );

					if ( ( nodeConst5.x > nodeConst5.z ) ) {

						nodeVar399 = v_positionWorld.z;

					} else {

						nodeVar399 = v_positionWorld.x;

					}

					nodeVar6 = textureSample( nodeUniform0, nodeUniform0_sampler, vec2<f32>( ( ( nodeVar399 * 0.053 ) + ( nodeVar4.y * 0.012 ) ), ( v_positionWorld.y * 0.011 ) ) );

					if ( nodeConst6 ) {

						nodeVar400 = 0.0;

					} else {

						nodeVar400 = 1.0;

					}

					let nodeConst8 = ( ( smoothstep( 0.5, 0.85, nodeVar6.z ) * smoothstep( 0.42, 0.62, mix( nodeVar3.y, nodeVar4.x, 0.45 ) ) ) * nodeVar400 );
					let nodeConst62 = ( mix( 1.0, ( ( nodeVar8.w * 0.34 ) + 0.8 ), nodeConst9 ) * mix( 1.0, ( ( ( nodeVar9.w * 0.3 ) + ( nodeVar9.x * 0.36 ) ) + 0.68 ), nodeConst10 ) );
					nodeVar97 = ( ( ( ( mix( nodeVar248, mix( vec3<f32>( 0.17, 0.07, 0.03 ), vec3<f32>( 0.26, 0.12, 0.05 ), nodeVar4.w ), nodeVar396 ) * mix( vec3<f32>( 1.06, 1.05, 1.03 ), vec3<f32>( 0.6, 0.6, 0.56 ), nodeConst11 ) ) * vec3<f32>( ( 1.0 - ( nodeConst8 * 0.42 ) ) ) ) * vec3<f32>( ( ( nodeVar4.w * 0.16 ) + 0.92 ) ) ) * vec3<f32>( nodeConst62 ) );

				}

				nodeVar96 = nodeVar97;

			} else {


				if ( ( nodeConst3 > 3.5 ) ) {

					nodeVar401 = vec3<f32>( 0.25818285291079235, 0.2746773120495699, 0.20155625378383743 );

				} else {


					if ( ( nodeConst3 > 2.5 ) ) {

						nodeVar402 = vec3<f32>( 0.46207699964472876, 0.16202937562896222, 0.11443537381770343 );

					} else {


						if ( ( nodeConst3 > 1.5 ) ) {

							nodeVar403 = vec3<f32>( 0.21223075740342198, 0.4232676699760063, 0.23839757380151394 );

						} else {


							if ( ( nodeConst3 > 0.5 ) ) {

								nodeVar404 = vec3<f32>( 0.34670405634441115, 0.3277780980458375, 0.2874408377161099 );

							} else {

								nodeVar404 = vec3<f32>( 0.3967552307153359, 0.3813260114221238, 0.33245153633549385 );

							}

							nodeVar403 = nodeVar404;

						}

						nodeVar402 = nodeVar403;

					}

					nodeVar401 = nodeVar402;

				}

				nodeVar96 = nodeVar401;

			}

			nodeVar29 = nodeVar96;

		}

		nodeVar0 = nodeVar29;

	}

	DiffuseColor = vec4<f32>( nodeVar0, 1.0 );
	DiffuseColor.w = ( DiffuseColor.w * object.nodeUniform7 );
	DiffuseColor.w = 1.0;
	Metalness = object.nodeUniform8;
	normalViewGeometry = normalize( v_normalViewGeometry );
	let nodeConst278 = max( abs( dpdx( normalViewGeometry ) ), abs( - dpdy( normalViewGeometry ) ) );
	Roughness = min( ( max( object.nodeUniform9, 0.045 ) + max( max( nodeConst278.x, nodeConst278.y ), nodeConst278.z ) ), 1.0 );
	SpecularColor = vec3<f32>( 0.04, 0.04, 0.04 );
	SpecularColorBlended = mix( vec3<f32>( 0.04, 0.04, 0.04 ), DiffuseColor.xyz, Metalness );
	SpecularF90 = 1.0;
	DiffuseContribution = ( DiffuseColor.xyz * vec3<f32>( ( 1.0 - object.nodeUniform8 ) ) );
	let nodeConst78 = ( ( nodeConst3 > 63.5 ) && ( nodeConst3 < 79.5 ) );
	let nodeConst79 = ( nodeConst3 > 79.5 );
	normalWorldGeometry = normalize( v_normalWorldGeometry );
	let nodeConst5 = abs( normalWorldGeometry );
	let nodeConst6 = ( nodeConst5.y > 0.6 );

	if ( ( ( nodeConst78 || nodeConst79 ) && ( ! nodeConst6 ) ) ) {

		let nodeConst80 = ( nodeVarying9 * vec4<f32>( 255.0 ) );
		let nodeConst90 = floor( nodeConst80.z );
		let nodeConst92 = ( nodeConst3 > 79.5 );

		if ( nodeConst92 ) {

			nodeVar407 = ( v_positionWorld.y / 3.2 );

		} else {

			nodeVar407 = ( ( v_positionWorld.y / 3.0 ) - ( ( nodeConst3 - 64.0 ) / 12.0 ) );

		}

		let nodeConst93 = floor( nodeVar407 );
		let nodeConst81 = floor( ( nodeConst80.w + 0.5 ) );
		nodeVar408 = fn5( u32( ( ( ( floor( ( nodeConst90 / 2.0 ) ) + ( nodeConst93 * 29.0 ) ) + ( nodeConst81 * 53.0 ) ) + 7.0 ) ) );

		if ( ( fract( ( nodeVar408 * 91.0 ) ) < 0.62 ) ) {

			nodeVar406 = mix( vec3<f32>( 1.0, 0.48, 0.17 ), vec3<f32>( 1.0, 0.72, 0.4 ), fract( ( nodeVar408 * 37.0 ) ) );

		} else {


			if ( ( fract( ( nodeVar408 * 91.0 ) ) < 0.8 ) ) {

				nodeVar409 = vec3<f32>( 0.62, 0.86, 1.0 );

			} else {


				if ( ( fract( ( nodeVar408 * 91.0 ) ) < 0.9 ) ) {

					nodeVar410 = vec3<f32>( 1.0, 0.24, 0.12 );

				} else {

					nodeVar410 = vec3<f32>( 0.5, 1.0, 0.74 );

				}

				nodeVar409 = nodeVar410;

			}

			nodeVar406 = nodeVar409;

		}

		let nodeConst96 = smoothstep( 70.0, 300.0, v_positionWorld.y );
		let nodeConst279 = step( ( 0.67 + ( nodeConst96 * -0.03 ) ), nodeVar408 );
		let nodeConst280 = fract( ( nodeVar408 * 59.0 ) );

		if ( ( ( nodeConst280 * 5.0 ) > 4.0 ) ) {

			nodeVar411 = vec3<f32>( 0.72, 0.7, 0.64 );

		} else {


			if ( ( ( nodeConst280 * 5.0 ) > 3.0 ) ) {

				nodeVar412 = vec3<f32>( 0.72, 0.5, 0.12 );

			} else {


				if ( ( ( nodeConst280 * 5.0 ) > 2.0 ) ) {

					nodeVar413 = vec3<f32>( 0.1, 0.22, 0.5 );

				} else {


					if ( ( ( nodeConst280 * 5.0 ) > 1.0 ) ) {

						nodeVar414 = vec3<f32>( 0.08, 0.36, 0.3 );

					} else {

						nodeVar414 = vec3<f32>( 0.62, 0.1, 0.07 );

					}

					nodeVar413 = nodeVar414;

				}

				nodeVar412 = nodeVar413;

			}

			nodeVar411 = nodeVar412;

		}

		let nodeConst107 = fract( nodeConst80.z );
		nodeVar52 = fn5( u32( ( ( ( ( nodeConst90 * 3.0 ) + ( nodeConst93 * 127.0 ) ) + ( nodeConst81 * 31.0 ) ) + 500.0 ) ) );

		if ( ( step( 0.8, fract( ( nodeVar52 * 53.0 ) ) ) > 0.5 ) ) {

			nodeVar415 = fract( ( nodeVar52 * 131.0 ) );

		} else {

			let nodeConst91 = floor( ( nodeConst81 * 1.7 ) );
			nodeVar41 = fn5( u32( ( ( ( ( floor( ( ( nodeConst90 + nodeConst91 ) / 4.0 ) ) * 13.0 ) + ( floor( ( ( nodeConst93 + ( nodeConst81 * 3.0 ) ) / 7.0 ) ) * 71.0 ) ) + ( nodeConst81 * 29.0 ) ) + 1700.0 ) ) );
			nodeVar415 = fract( ( nodeVar41 * 37.0 ) );

		}

		nodeVar54 = nodeVar415;
		let nodeConst103 = step( nodeVar54, 0.24 );
		let nodeConst104 = ( step( 0.24, nodeVar54 ) * step( nodeVar54, 0.5 ) );
		let nodeConst105 = ( step( 0.5, nodeVar54 ) * step( nodeVar54, 0.78 ) );
		let nodeConst106 = step( 0.78, nodeVar54 );
		let nodeConst91 = floor( ( nodeConst81 * 1.7 ) );
		nodeVar41 = fn5( u32( ( ( ( ( floor( ( ( nodeConst90 + nodeConst91 ) / 4.0 ) ) * 13.0 ) + ( floor( ( ( nodeConst93 + ( nodeConst81 * 3.0 ) ) / 7.0 ) ) * 71.0 ) ) + ( nodeConst81 * 29.0 ) ) + 1700.0 ) ) );
		nodeVar55 = ( ( ( ( ( nodeConst103 * 0.3 ) + ( nodeConst104 * 0.14 ) ) + ( nodeConst105 * 0.16 ) ) + ( nodeConst106 * 0.32 ) ) + ( fract( ( nodeVar41 * 91.0 ) ) * 0.06 ) );
		nodeVar56 = ( ( ( ( nodeConst103 * 0.68 ) + ( nodeConst104 * 0.84 ) ) + ( nodeConst105 * 0.82 ) ) + ( nodeConst106 * 0.66 ) );
		nodeVar80 = ( ( nodeConst107 - nodeVar55 ) / ( nodeVar56 - nodeVar55 ) );
		nodeVar58 = ( ( ( ( nodeConst103 * 1.3 ) + ( nodeConst104 * 0.92 ) ) + ( nodeConst105 * 0.12 ) ) + ( nodeConst106 * 0.8 ) );

		if ( nodeConst92 ) {

			nodeVar416 = 3.2;

		} else {

			nodeVar416 = 3.0;

		}

		let nodeConst108 = ( fract( nodeVar407 ) * nodeVar416 );
		let nodeConst281 = max( step( 0.7, fract( ( nodeVar408 * 43.0 ) ) ), step( ( fract( ( nodeVar408 * 17.0 ) ) * 1.6 ), nodeVar80 ) );
		let nodeConst10 = smoothstep( 18.0, 4.0, length( ( v_positionWorld - render.cameraPosition ) ) );
		nodeVar60 = ( 2.36 + ( fract( ( nodeVar41 * 57.0 ) ) * 0.2 ) );
		let nodeConst111 = max( fwidth( nodeConst80.z ), 0.004 );
		let nodeConst102 = max( fwidth( v_positionWorld.y ), 0.02 );
		let nodeConst101 = step( 0.1, fract( ( nodeVar52 * 17.0 ) ) );
		nodeVar73 = ( ( ( smoothstep( ( nodeVar55 - nodeConst111 ), ( nodeVar55 + nodeConst111 ), nodeConst107 ) * ( 1.0 - smoothstep( ( nodeVar56 - nodeConst111 ), ( nodeVar56 + nodeConst111 ), nodeConst107 ) ) ) * ( smoothstep( ( nodeVar58 - nodeConst102 ), ( nodeVar58 + nodeConst102 ), nodeConst108 ) * ( 1.0 - smoothstep( ( nodeVar60 - nodeConst102 ), ( nodeVar60 + nodeConst102 ), nodeConst108 ) ) ) ) * nodeConst101 );
		nodeVar417 = 1.0;
		nodeVar82 = vec2<f32>( ( ( nodeConst107 - ( ( nodeVar55 + nodeVar56 ) * 0.5 ) ) * 2.9 ), nodeConst108 );
		nodeVar74 = normalize( ( v_positionWorld - render.cameraPosition ) );
		let nodeConst142 = dpdx( v_positionWorld );
		let nodeConst143 = - dpdy( v_positionWorld );
		let nodeConst144 = ( ( nodeConst142 * vec3<f32>( nodeConst143.y ) ) - ( nodeConst143 * vec3<f32>( nodeConst142.y ) ) );
		let nodeConst145 = ( nodeConst90 + nodeConst107 );
		nodeVar75 = min( abs( dot( nodeVar74, normalWorldGeometry ) ), 1.0 );
		nodeVar83 = ( vec2<f32>( ( ( dot( nodeVar74, nodeConst144 ) * sign( ( ( dpdx( nodeConst145 ) * nodeConst143.y ) - ( - dpdy( nodeConst145 ) * nodeConst142.y ) ) ) ) / max( length( nodeConst144 ), 1e-8 ) ), nodeVar74.y ) / vec2<f32>( max( nodeVar75, 0.09 ) ) );
		nodeVar418 = vec4<f32>( nodeVar82, nodeVar83 );
		nodeVar81 = max( ( nodeConst111 * 2.9 ), nodeConst102 );
		nodeVar84 = smoothstep( 0.34, 0.085, nodeVar81 );
		nodeVar419 = vec4<f32>( nodeVar52, nodeVar84, nodeConst279, nodeVar73 );

		if ( ( ( ( nodeVar419.y * nodeVar419.z ) * nodeVar419.w ) > 0.01 ) ) {

			let nodeConst282 = vec2<f32>( ( ( fract( ( nodeVar419.x * 421.0 ) ) * 0.5 ) + 1.22 ), 1.397 );
			nodeVar420 = ( ( nodeConst282 - ( ( nodeVar418.xy - vec2<f32>( 0.0, nodeConst282.y ) ) * sign( nodeVar418.zw ) ) ) / max( abs( nodeVar418.zw ), vec2<f32>( 0.0001, 0.0001 ) ) );
			roomDepth = ( ( fract( ( nodeVar419.x * 167.0 ) ) * 2.24 ) + 1.8 );
			let nodeConst283 = max( min( roomDepth, min( nodeVar420.x, nodeVar420.y ) ), 0.0 );
			roomHit = vec3<f32>( ( nodeVar418.xy + ( nodeVar418.zw * vec2<f32>( nodeConst283 ) ) ), nodeConst283 );
			nodeVar421 = ( roomHit - vec3<f32>( ( fract( ( nodeVar419.x * 73.0 ) ) - 0.5 ), 2.32, ( roomDepth * 0.56 ) ) );
			let nodeConst284 = smoothstep( ( roomDepth - 0.15 ), roomDepth, roomHit.z );
			let nodeConst285 = ( ( fract( ( nodeVar419.x * 433.0 ) ) * 0.41 ) + 0.88 );
			let nodeConst286 = ( nodeVar418.x + ( nodeVar418.z * 0.47 ) );
			nodeVar417 = mix( 1.0, ( ( ( ( ( ( 3.15 / ( dot( nodeVar421, nodeVar421 ) + 0.83 ) ) * 0.87 ) + 0.12 ) * ( 1.0 - max( ( ( smoothstep( 0.12, 0.04, abs( ( roomHit.x - ( ( fract( ( nodeVar419.x * 91.0 ) ) * 1.7 ) - 0.85 ) ) ) ) * nodeConst284 ) * 0.54 ), ( ( smoothstep( ( fract( ( nodeVar419.x * 149.0 ) ) + 1.05 ), 0.87, roomHit.y ) * nodeConst284 ) * 0.72 ) ) ) ) * ( ( smoothstep( 2.59, 2.79, roomHit.y ) * 0.63 ) + 1.0 ) ) * ( 1.0 - ( ( ( ( smoothstep( ( nodeConst285 + 0.1 ), nodeConst285, ( nodeVar418.y + ( nodeVar418.w * 0.47 ) ) ) * step( 0.71, fract( ( nodeVar419.x * 319.0 ) ) ) ) * smoothstep( 0.43, 0.26, abs( ( fract( ( nodeConst286 * 3.9 ) ) - 0.5 ) ) ) ) * smoothstep( 0.86, 0.33, abs( nodeConst286 ) ) ) * 0.79 ) ) ), nodeVar419.y );
			

		}

		let nodeConst133 = ( step( 0.64, fract( ( nodeVar52 * 211.0 ) ) ) * step( mix( nodeVar58, nodeVar60, ( ( fract( ( nodeVar52 * 311.0 ) ) * 0.7 ) + 0.1 ) ), nodeConst108 ) );
		let nodeConst146 = ( nodeVar82 + ( nodeVar83 * vec2<f32>( 0.21 ) ) );
		nodeVar85 = mix( 1.0, smoothstep( nodeVar81, ( - nodeVar81 ), max( ( abs( nodeConst146.x ) - ( ( nodeVar56 - nodeVar55 ) * 1.45 ) ), max( ( nodeVar58 - nodeConst146.y ), ( nodeConst146.y - nodeVar60 ) ) ) ), nodeVar84 );
		nodeVar57 = ( max( ( nodeVar55 - nodeConst107 ), ( nodeConst107 - nodeVar56 ) ) * 2.9 );
		nodeVar61 = max( nodeVar57, max( ( nodeVar58 - nodeConst108 ), ( nodeConst108 - nodeVar60 ) ) );
		let nodeConst134 = max( ( max( ( smoothstep( ( 0.32 - nodeConst111 ), ( 0.32 + nodeConst111 ), nodeVar80 ) * ( 1.0 - smoothstep( ( 0.35 - nodeConst111 ), ( 0.35 + nodeConst111 ), nodeVar80 ) ) ), ( smoothstep( ( 0.65 - nodeConst111 ), ( 0.65 + nodeConst111 ), nodeVar80 ) * ( 1.0 - smoothstep( ( 0.68 - nodeConst111 ), ( 0.68 + nodeConst111 ), nodeVar80 ) ) ) ) * nodeConst104 ), ( max( ( smoothstep( ( 0.485 - nodeConst111 ), ( 0.485 + nodeConst111 ), nodeVar80 ) * ( 1.0 - smoothstep( ( 0.515 - nodeConst111 ), ( 0.515 + nodeConst111 ), nodeVar80 ) ) ), ( smoothstep( ( 1.86 - nodeConst102 ), ( 1.86 + nodeConst102 ), nodeConst108 ) * ( 1.0 - smoothstep( ( 1.92 - nodeConst102 ), ( 1.92 + nodeConst102 ), nodeConst108 ) ) ) ) * max( nodeConst106, nodeConst105 ) ) );
		let nodeConst135 = ( nodeVar80 * 7.0 );
		let nodeConst136 = fwidth( nodeConst135 );
		let nodeConst137 = ( nodeConst108 / 0.5 );
		let nodeConst138 = fwidth( nodeConst137 );
		let nodeConst139 = ( max( mix( ( 1.0 - smoothstep( 0.1, ( nodeConst136 + 0.1 ), abs( ( fract( nodeConst135 ) - 0.5 ) ) ) ), 0.2, smoothstep( 0.25, 0.8, nodeConst136 ) ), mix( ( 1.0 - smoothstep( 0.05, ( nodeConst138 + 0.05 ), abs( ( fract( nodeConst137 ) - 0.5 ) ) ) ), 0.1, smoothstep( 0.25, 0.8, nodeConst138 ) ) ) * nodeConst103 );
		let nodeConst157 = ( smoothstep( ( 0.06 - nodeConst111 ), ( 0.06 + nodeConst111 ), nodeConst107 ) * ( 1.0 - smoothstep( ( 0.94 - nodeConst111 ), ( 0.94 + nodeConst111 ), nodeConst107 ) ) );
		let nodeConst158 = ( nodeConst105 * nodeConst101 );
		let nodeConst160 = ( ( nodeConst157 * ( smoothstep( ( 0.14 - nodeConst102 ), ( 0.14 + nodeConst102 ), nodeConst108 ) * ( 1.0 - smoothstep( ( 1.06 - nodeConst102 ), ( 1.06 + nodeConst102 ), nodeConst108 ) ) ) ) * nodeConst158 );
		let nodeConst161 = ( nodeConst107 * 26.0 );
		let nodeConst162 = fwidth( nodeConst161 );
		let nodeConst159 = step( 0.45, fract( ( nodeVar41 * 83.0 ) ) );
		let nodeConst163 = max( max( mix( ( 1.0 - smoothstep( 0.12, ( nodeConst162 + 0.12 ), abs( ( fract( nodeConst161 ) - 0.5 ) ) ) ), 0.24, smoothstep( 0.25, 0.8, nodeConst162 ) ), ( smoothstep( ( 0.98 - nodeConst102 ), ( 0.98 + nodeConst102 ), nodeConst108 ) * ( 1.0 - smoothstep( ( 1.06 - nodeConst102 ), ( 1.06 + nodeConst102 ), nodeConst108 ) ) ) ), nodeConst159 );
		let nodeConst166 = ( nodeConst111 * 6.0 );
		let nodeConst167 = fract( ( nodeConst107 * 6.0 ) );
		let nodeConst164 = fract( ( ( nodeVar52 * 77.0 ) + ( floor( ( nodeConst107 * 6.0 ) ) * 0.37 ) ) );
		let nodeConst168 = ( 1.02 - ( nodeConst164 * 0.6 ) );
		let nodeConst169 = ( ( ( ( ( ( smoothstep( ( 0.1 - nodeConst166 ), ( 0.1 + nodeConst166 ), nodeConst167 ) * ( 1.0 - smoothstep( ( 0.9 - nodeConst166 ), ( 0.9 + nodeConst166 ), nodeConst167 ) ) ) * ( smoothstep( ( nodeConst168 - nodeConst102 ), ( nodeConst168 + nodeConst102 ), nodeConst108 ) * ( 1.0 - smoothstep( ( 1.12 - nodeConst102 ), ( 1.12 + nodeConst102 ), nodeConst108 ) ) ) ) * step( 0.45, fract( ( nodeConst164 * 13.0 ) ) ) ) * step( 0.5, fract( ( nodeVar52 * 173.0 ) ) ) ) * nodeConst157 ) * nodeConst158 );
		nodeVar422 = vec3<f32>( 0.0, 0.0, 0.0 );

		if ( ( nodeConst5.x > nodeConst5.z ) ) {

			nodeVar423 = v_positionWorld.z;

		} else {

			nodeVar423 = v_positionWorld.x;

		}

		nodeVar424 = vec4<f32>( nodeVar423, v_positionWorld.y, nodeConst108, nodeConst102 );
		let nodeConst182 = ( nodeVar423 / 26.0 );
		nodeVar94 = ( ( fract( ( nodeConst182 + ( cos( ( nodeConst182 * 2.3 ) ) * 0.16 ) ) ) - 0.5 ) * 26.0 );
		let nodeConst181 = ( max( fwidth( nodeVar423 ), 0.02 ) * 0.5 );
		nodeVar425 = vec4<f32>( nodeVar94, nodeConst181, nodeVar73, nodeVar408 );
		let nodeConst98 = ( ( v_positionWorld.xz - ( normalWorldGeometry.xz * vec2<f32>( 0.7 ) ) ) / vec2<f32>( 26.0 ) );
		let nodeConst99 = floor( vec2<f32>( ( nodeConst98.x + ( cos( ( nodeConst98.x * 2.3 ) ) * 0.16 ) ), ( nodeConst98.y + ( cos( ( nodeConst98.y * 2.3 ) ) * 0.16 ) ) ) );
		nodeVar49 = fn5( u32( ( ( ( ( nodeConst99.x + 400.0 ) * 131.0 ) + ( nodeConst99.y + 400.0 ) ) + 5200.0 ) ) );
		nodeVar65 = smoothstep( 0.07, 0.17, nodeConst111 );
		let nodeConst183 = ( smoothstep( ( 12.2 - nodeConst181 ), ( 12.2 + nodeConst181 ), abs( nodeVar94 ) ) * nodeVar65 );
		nodeVar426 = vec2<f32>( nodeVar49, nodeConst183 );

		if ( ( nodeVar65 > 0.0 ) ) {

			nodeVar427 = fn5( u32( ( ( ( ( ( floor( ( nodeVar424.x / 11.0 ) ) + 400.0 ) * 7.0 ) + ( floor( ( nodeVar424.y / 9.0 ) ) * 983.0 ) ) + floor( ( nodeVar426.x * 97.0 ) ) ) + 3700.0 ) ) );

			if ( ( fract( ( nodeVar427 * 23.0 ) ) < 0.78 ) ) {

				nodeVar428 = vec3<f32>( 1.0, 0.58, 0.27 );

			} else {

				nodeVar428 = vec3<f32>( 0.7, 0.86, 1.0 );

			}

			let nodeConst287 = ( ( fract( ( nodeVar426.x * 13.0 ) ) - 0.5 ) * 13.0 );
			let nodeConst288 = ( nodeConst287 - 0.9 );
			let nodeConst289 = ( nodeConst287 + 0.9 );
			let nodeConst290 = fract( ( nodeVar426.x * 67.0 ) );

			if ( ( ( nodeConst290 * 4.0 ) > 3.0 ) ) {

				nodeVar429 = vec3<f32>( 1.0, 0.2, 0.5 );

			} else {


				if ( ( ( nodeConst290 * 4.0 ) > 2.0 ) ) {

					nodeVar430 = vec3<f32>( 1.0, 0.55, 0.12 );

				} else {


					if ( ( ( nodeConst290 * 4.0 ) > 1.0 ) ) {

						nodeVar431 = vec3<f32>( 0.1, 0.95, 0.72 );

					} else {

						nodeVar431 = vec3<f32>( 1.0, 0.1, 0.05 );

					}

					nodeVar430 = nodeVar431;

				}

				nodeVar429 = nodeVar430;

			}

			let nodeConst291 = ( nodeVar424.w / 1.7 );
			let nodeConst292 = ( fract( ( ( nodeVar424.y / 74.0 ) + fract( ( nodeVar426.x * 83.0 ) ) ) ) * 74.0 );
			let nodeConst293 = fract( ( nodeConst292 / 1.7 ) );
			let nodeConst294 = ( ( ( fract( ( nodeVar426.x * 47.0 ) ) * 13.0 ) + 15.0 ) + 8.0 );
			nodeVar422 = ( mix( mix( ( ( ( ( nodeVar428 * vec3<f32>( ( step( 0.52, nodeVar427 ) * step( 0.3, fract( ( nodeVar425.w * 131.0 ) ) ) ) ) ) * vec3<f32>( nodeVar425.z ) ) * vec3<f32>( ( ( fract( ( nodeVar427 * 57.0 ) ) * 0.5 ) + 0.5 ) ) ) * vec3<f32>( 0.85 ) ), ( mix( vec3<f32>( 1.0, 0.66, 0.36 ), vec3<f32>( 0.72, 1.0, 0.82 ), step( 0.6, fract( ( nodeVar426.x * 19.0 ) ) ) ) * vec3<f32>( 0.62 ) ), ( ( ( ( smoothstep( ( nodeConst288 - nodeVar425.y ), ( nodeConst288 + nodeVar425.y ), nodeVar425.x ) * ( 1.0 - smoothstep( ( nodeConst289 - nodeVar425.y ), ( nodeConst289 + nodeVar425.y ), nodeVar425.x ) ) ) * step( 0.5, fract( ( nodeVar426.x * 71.0 ) ) ) ) * step( 0.3, fn5( u32( ( ( floor( ( ( nodeVar424.y / 38.0 ) + fract( ( nodeVar426.x * 5.0 ) ) ) ) + ( floor( ( nodeVar426.x * 977.0 ) ) * 41.0 ) ) + 60.0 ) ) ) ) ) * ( smoothstep( ( 0.5 - nodeVar424.w ), ( 0.5 + nodeVar424.w ), nodeVar424.z ) * ( 1.0 - smoothstep( ( 2.3 - nodeVar424.w ), ( 2.3 + nodeVar424.w ), nodeVar424.z ) ) ) ) ), ( ( nodeVar429 * vec3<f32>( ( ( ( smoothstep( ( 0.14 - nodeConst291 ), ( 0.14 + nodeConst291 ), nodeConst293 ) * ( 1.0 - smoothstep( ( 0.86 - nodeConst291 ), ( 0.86 + nodeConst291 ), nodeConst293 ) ) ) * 0.75 ) + 0.25 ) ) ) * vec3<f32>( 0.8 ) ), ( ( ( smoothstep( ( 10.1 - nodeVar425.y ), ( 10.1 + nodeVar425.y ), nodeVar425.x ) * ( 1.0 - smoothstep( ( 11.7 - nodeVar425.y ), ( 11.7 + nodeVar425.y ), nodeVar425.x ) ) ) * ( smoothstep( ( 8.0 - nodeVar424.w ), ( 8.0 + nodeVar424.w ), nodeConst292 ) * ( 1.0 - smoothstep( ( nodeConst294 - nodeVar424.w ), ( nodeConst294 + nodeVar424.w ), nodeConst292 ) ) ) ) * step( 0.74, fract( ( nodeVar426.x * 29.0 ) ) ) ) ) * vec3<f32>( ( 1.0 - nodeVar426.y ) ) );
			

		}

		nodeVar405 = mix( ( ( ( ( ( ( ( nodeVar406 * vec3<f32>( ( ( ( ( fract( ( nodeVar408 * 23.0 ) ) * fract( ( nodeVar408 * 23.0 ) ) ) * 1.9 ) + 0.35 ) * nodeConst279 ) ) ) * mix( vec3<f32>( 1.0, 1.0, 1.0 ), ( ( nodeVar411 * vec3<f32>( 1.6 ) ) + vec3<f32>( 0.25 ) ), step( 0.7, fract( ( nodeVar408 * 43.0 ) ) ) ) ) * vec3<f32>( mix( 1.0, 0.3, step( ( fract( ( nodeVar408 * 17.0 ) ) * 1.6 ), nodeVar80 ) ) ) ) * vec3<f32>( mix( 1.0, ( ( ( ( ( cos( ( ( nodeVar80 * ( ( fract( ( nodeVar408 * 67.0 ) ) * 16.0 ) + 30.0 ) ) + ( cos( ( ( nodeVar80 * 9.0 ) + ( fract( ( nodeVar408 * 71.0 ) ) * 6.0 ) ) ) * 1.6 ) ) ) * 0.5 ) + 0.5 ) * 0.62 ) + 0.38 ) * ( ( smoothstep( ( nodeVar58 - 0.1 ), ( nodeVar58 + 0.45 ), nodeConst108 ) * 0.4 ) + 0.6 ) ), ( nodeConst281 * nodeConst10 ) ) ) ) * vec3<f32>( mix( 0.45, 1.3, smoothstep( nodeVar58, nodeVar60, nodeConst108 ) ) ) ) * vec3<f32>( ( ( nodeVar73 * ( mix( nodeVar417, 0.78, max( nodeConst281, nodeConst133 ) ) * ( ( nodeVar85 * 0.87 ) + 0.09 ) ) ) + ( ( ( smoothstep( 0.32, -0.015, nodeVar61 ) * ( 1.0 - nodeVar73 ) ) * 0.093 ) * nodeConst101 ) ) ) ) * vec3<f32>( ( ( ( 1.0 - max( nodeConst134, ( nodeConst139 * 0.8 ) ) ) * ( 1.0 - ( nodeConst160 * nodeConst163 ) ) ) * ( 1.0 - nodeConst169 ) ) ) ), nodeVar422, nodeVar65 );

	} else {


		if ( ( nodeConst78 || nodeConst79 ) ) {

			nodeVar432 = vec3<f32>( 0.0, 0.0, 0.0 );

		} else {


			if ( ( nodeConst3 == 25.0 ) ) {

				let nodeConst80 = ( nodeVarying9 * vec4<f32>( 255.0 ) );
				let nodeConst90 = floor( nodeConst80.z );
				let nodeConst92 = ( nodeConst3 > 79.5 );

				if ( nodeConst92 ) {

					nodeVar434 = ( v_positionWorld.y / 3.2 );

				} else {

					nodeVar434 = ( ( v_positionWorld.y / 3.0 ) - ( ( nodeConst3 - 64.0 ) / 12.0 ) );

				}

				let nodeConst93 = floor( nodeVar434 );
				let nodeConst81 = floor( ( nodeConst80.w + 0.5 ) );
				let nodeConst295 = fn5( u32( ( ( ( floor( ( nodeConst90 / 2.0 ) ) + ( nodeConst93 * 29.0 ) ) + ( nodeConst81 * 53.0 ) ) + 7.0 ) ) );
				let nodeConst296 = fn5( u32( ( nodeConst295 * 377.0 ) ) );

				if ( ( nodeConst5.x > nodeConst5.z ) ) {

					nodeVar435 = v_positionWorld.z;

				} else {

					nodeVar435 = v_positionWorld.x;

				}

				let nodeConst297 = fn5( u32( ( ( ( floor( ( nodeVar435 / 3.2 ) ) + 9000.0 ) + ( floor( ( v_positionWorld.y / 3.8 ) ) * 37.0 ) ) + ( nodeConst81 * 13.0 ) ) ) );
				let nodeConst254 = ( nodeVar435 / 1.6 );
				let nodeConst255 = fwidth( nodeConst254 );
				let nodeConst256 = ( step( 0.1, fract( ( v_positionWorld.y / 3.8 ) ) ) * ( 1.0 - ( ( 1.0 - smoothstep( ( 0.08 * 0.5 ), ( nodeConst255 + 0.04 ), abs( ( fract( ( nodeConst254 - 0.5 ) ) - 0.5 ) ) ) ) * ( 1.0 - smoothstep( 0.12, 0.5, nodeConst255 ) ) ) ) );

				if ( ( ( nodeConst3 == 25.0 ) && ( ! nodeConst6 ) ) ) {

					nodeVar436 = 1.0;

				} else {

					nodeVar436 = 0.0;

				}

				let nodeConst298 = fract( ( v_positionWorld.y / 3.8 ) );
				let nodeConst299 = ( ( smoothstep( 0.1, 0.9, nodeConst298 ) * 0.5 ) + 0.12 );
				let nodeConst300 = fract( ( nodeVar435 / 3.2 ) );
				let nodeConst301 = fract( ( nodeConst300 * 2.0 ) );
				let nodeConst253 = smoothstep( 40.0, 220.0, length( ( v_positionWorld - render.cameraPosition ) ) );
				nodeVar433 = ( ( ( ( mix( mix( vec3<f32>( 1.0, 0.5, 0.2 ), vec3<f32>( 1.0, 0.7, 0.4 ), nodeConst296 ), vec3<f32>( 0.6, 0.85, 1.0 ), step( 0.84, fn5( u32( ( nodeConst295 * 911.0 ) ) ) ) ) * vec3<f32>( ( ( nodeConst296 * 1.5 ) + 0.7 ) ) ) * vec3<f32>( ( ( step( 0.88, nodeConst297 ) * nodeConst256 ) * nodeVar436 ) ) ) * vec3<f32>( 0.55 ) ) * mix( mix( ( mix( mix( vec3<f32>( nodeConst299 ), ( ( mix( vec3<f32>( 0.3, 0.22, 0.16 ), vec3<f32>( 0.5, 0.42, 0.32 ), fn5( u32( ( ( floor( ( nodeVar435 / 0.16 ) ) + ( floor( ( nodeConst298 * 9.0 ) ) * 71.0 ) ) + ( nodeConst297 * 997.0 ) ) ) ) ) * vec3<f32>( step( 0.12, fract( ( nodeConst298 * 9.0 ) ) ) ) ) * vec3<f32>( ( nodeConst299 + 0.15 ) ) ), ( ( smoothstep( ( 0.38 - 0.01 ), ( 0.38 + 0.01 ), nodeConst298 ) * ( 1.0 - smoothstep( ( 0.74 - 0.01 ), ( 0.74 + 0.01 ), nodeConst298 ) ) ) * ( smoothstep( ( 0.06 - 0.01 ), ( 0.06 + 0.01 ), nodeConst300 ) * ( 1.0 - smoothstep( ( 0.5 - 0.01 ), ( 0.5 + 0.01 ), nodeConst300 ) ) ) ) ), vec3<f32>( 0.035, 0.04, 0.05 ), max( ( ( smoothstep( ( 0.1 - 0.008 ), ( 0.1 + 0.008 ), nodeConst298 ) * ( 1.0 - smoothstep( ( 0.3 - 0.008 ), ( 0.3 + 0.008 ), nodeConst298 ) ) ) * ( smoothstep( ( 0.16 - 0.01 ), ( 0.16 + 0.01 ), nodeConst300 ) * ( 1.0 - smoothstep( ( 0.84 - 0.01 ), ( 0.84 + 0.01 ), nodeConst300 ) ) ) ), ( ( smoothstep( ( 0.3 - 0.008 ), ( 0.3 + 0.008 ), nodeConst298 ) * ( 1.0 - smoothstep( ( 0.44 - 0.008 ), ( 0.44 + 0.008 ), nodeConst298 ) ) ) * max( ( smoothstep( ( 0.24 - 0.01 ), ( 0.24 + 0.01 ), nodeConst300 ) * ( 1.0 - smoothstep( ( 0.36 - 0.01 ), ( 0.36 + 0.01 ), nodeConst300 ) ) ), ( smoothstep( ( 0.62 - 0.01 ), ( 0.62 + 0.01 ), nodeConst300 ) * ( 1.0 - smoothstep( ( 0.74 - 0.01 ), ( 0.74 + 0.01 ), nodeConst300 ) ) ) ) ) ) ) + vec3<f32>( ( ( ( smoothstep( ( 0.8 - 0.012 ), ( 0.8 + 0.012 ), nodeConst298 ) * ( 1.0 - smoothstep( ( 0.84 - 0.012 ), ( 0.84 + 0.012 ), nodeConst298 ) ) ) * ( smoothstep( ( 0.12 - 0.03 ), ( 0.12 + 0.03 ), nodeConst301 ) * ( 1.0 - smoothstep( ( 0.88 - 0.03 ), ( 0.88 + 0.03 ), nodeConst301 ) ) ) ) * 1.7 ) ) ), ( ( vec3<f32>( 0.62, 0.5, 0.34 ) * vec3<f32>( mix( 0.72, 1.0, step( 0.3, fract( ( v_positionWorld.y / 0.09 ) ) ) ) ) ) * vec3<f32>( ( ( nodeConst298 * 0.35 ) + 0.55 ) ) ), step( 0.66, fn5( u32( ( nodeConst297 * 613.0 ) ) ) ) ), vec3<f32>( 1.0, 1.0, 1.0 ), nodeConst253 ) );

			} else {

				let nodeConst185 = ( nodeConst3 == 24.0 );

				if ( nodeConst185 ) {

					let nodeConst80 = ( nodeVarying9 * vec4<f32>( 255.0 ) );
					nodeVar99 = vec4<f32>( ( nodeUniform5.value[ i32( floor( ( nodeConst80.y + 0.5 ) ) ) ].xyz * vec3<f32>( 0.45 ) ), 0.0 );
					let nodeConst186 = floor( ( nodeConst80.w / 4.0 ) );

					if ( ( ( ( ( nodeConst3 == 24.0 ) && ( ! nodeConst6 ) ) && ( nodeConst186 > 0.5 ) ) && ( nodeConst186 < 31.5 ) ) ) {

						nodeVar438 = 1.0;

					} else {

						nodeVar438 = 0.0;

					}

					let nodeConst187 = floor( ( nodeConst80.z / 4.0 ) );
					let nodeConst188 = ( ( ( nodeConst80.z - ( nodeConst187 * 4.0 ) ) - 1.0 ) * 0.5 );
					let nodeConst189 = ( nodeConst186 > 31.5 );

					if ( nodeConst189 ) {

						nodeVar439 = 32.0;

					} else {

						nodeVar439 = 0.0;

					}

					let nodeConst190 = max( ( ( nodeConst186 - nodeVar439 ) / 6.0 ), 1.0 );
					let nodeConst191 = ( nodeConst190 * 3.4 );
					let nodeConst192 = max( floor( ( ( nodeConst191 / 2.7 ) + 0.5 ) ), 1.0 );
					let nodeConst193 = ( clamp( nodeConst188, 0.0, 0.9999 ) * nodeConst192 );
					let nodeConst194 = ( nodeConst191 / nodeConst192 );
					let nodeConst195 = ( fract( nodeConst193 ) * nodeConst194 );
					let nodeConst196 = ( ( ( nodeConst80.w - ( nodeConst186 * 4.0 ) ) - 1.0 ) * 0.5 );
					let nodeConst197 = ( nodeConst196 * 3.4 );

					if ( ( ( nodeVar438 * ( ( step( 0.11, nodeConst195 ) * step( nodeConst195, ( nodeConst194 - 0.11 ) ) ) * step( nodeConst197, 2.85 ) ) ) > 0.5 ) ) {

						let nodeConst198 = ( ( ( nodeConst187 * 11.0 ) + ( floor( nodeConst193 ) * 3.0 ) ) + tsl_mod_float( nodeConst187, 7.0 ) );

						if ( ( fn5( u32( ( nodeConst198 + 4.0 ) ) ) > 0.25 ) ) {

							let nodeConst199 = fn5( u32( ( nodeConst198 + 9.0 ) ) );

							if ( ( nodeConst199 < 0.3 ) ) {

								nodeVar440 = vec3<f32>( 0.13, 0.17, 0.145 );

							} else {


								if ( ( nodeConst199 < 0.5 ) ) {

									nodeVar441 = vec3<f32>( 0.22, 0.1, 0.065 );

								} else {


									if ( ( nodeConst199 < 0.72 ) ) {

										nodeVar442 = vec3<f32>( 0.12, 0.15, 0.185 );

									} else {

										nodeVar442 = vec3<f32>( 0.25, 0.245, 0.225 );

									}

									nodeVar441 = nodeVar442;

								}

								nodeVar440 = nodeVar441;

							}


							if ( nodeConst6 ) {

								nodeVar443 = v_positionWorld.xz;

							} else {


								if ( ( nodeConst5.x > nodeConst5.z ) ) {

									nodeVar444 = v_positionWorld.z;

								} else {

									nodeVar444 = v_positionWorld.x;

								}

								nodeVar443 = vec2<f32>( nodeVar444, v_positionWorld.y );

							}

							let nodeConst7 = vec2<f32>( ( ( nodeVar443.x * 0.81 ) - ( nodeVar443.y * 0.59 ) ), ( ( nodeVar443.x * 0.59 ) + ( nodeVar443.y * 0.81 ) ) );
							nodeVar4 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 0.13 ) ) + vec2<f32>( 0.31, 0.17 ) ) );
							nodeVar3 = textureSample( nodeUniform0, nodeUniform0_sampler, ( nodeConst7 * vec2<f32>( 0.021 ) ) );
							let nodeConst200 = ( ( nodeVar4.x * 0.6 ) + ( nodeVar3.y * 0.4 ) );
							let nodeConst201 = smoothstep( 0.35, 0.75, ( ( nodeConst200 * 0.75 ) + ( smoothstep( 0.9, 0.05, nodeConst197 ) * 0.45 ) ) );

							if ( nodeConst185 ) {

								let nodeConst202 = ( ( ( nodeConst195 - ( nodeConst194 * 0.5 ) ) / 0.5 ) + 1.0 );
								let nodeConst203 = floor( ( fn5( u32( ( ( ( nodeConst198 * 5.0 ) + ( floor( nodeConst202 ) * 3.0 ) ) + 200.0 ) ) ) * 7.99 ) );
								let nodeConst204 = ( ( ( nodeConst197 - 1.55 ) / 0.5 ) + 0.5 );
								nodeVar445 = vec2<f32>( ( ( tsl_mod_float( nodeConst203, 4.0 ) + fract( nodeConst202 ) ) / 4.0 ), ( 1.0 - ( ( ( floor( ( nodeConst203 / 4.0 ) ) + 8.0 ) + ( 1.0 - nodeConst204 ) ) / 10.0 ) ) );

							} else {


								if ( ( nodeConst190 < 1.45 ) ) {

									nodeVar446 = 1.0;

								} else {


									if ( ( nodeConst190 < 2.4 ) ) {

										nodeVar447 = 2.0;

									} else {

										nodeVar447 = 4.0;

									}

									nodeVar446 = nodeVar447;

								}


								if ( nodeConst189 ) {

									nodeVar448 = ( 1.0 - nodeConst196 );

								} else {

									nodeVar448 = nodeConst188;

								}

								let nodeConst205 = ( clamp( nodeVar448, 0.0, 0.999 ) * nodeVar446 );
								let nodeConst206 = floor( nodeConst205 );

								if ( nodeConst189 ) {

									let nodeConst207 = ( nodeConst190 / nodeVar446 );
									let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
									nodeVar449 = ( ( ( nodeConst188 - 0.5 ) / nodeConst208 ) + 0.5 );

								} else {

									let nodeConst207 = ( nodeConst190 / nodeVar446 );
									let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
									let nodeConst209 = ( ( ( ( fract( nodeConst205 ) - 0.5 ) * nodeConst207 ) / nodeConst208 ) + 0.5 );
									nodeVar449 = nodeConst209;

								}


								if ( nodeConst189 ) {

									let nodeConst207 = ( nodeConst190 / nodeVar446 );
									let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
									let nodeConst209 = ( ( ( ( fract( nodeConst205 ) - 0.5 ) * nodeConst207 ) / nodeConst208 ) + 0.5 );
									nodeVar450 = ( 1.0 - nodeConst209 );

								} else {

									let nodeConst207 = ( nodeConst190 / nodeVar446 );
									let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
									nodeVar450 = ( ( ( nodeConst196 - 0.5 ) / nodeConst208 ) + 0.5 );

								}

								nodeVar445 = vec2<f32>( ( ( ( ( 4.0 - nodeVar446 ) + nodeConst206 ) + nodeVar449 ) / 4.0 ), ( 1.0 - ( ( tsl_mod_float( nodeConst187, 8.0 ) + ( 1.0 - nodeVar450 ) ) / 10.0 ) ) );

							}

							nodeVar113 = textureSample( nodeUniform6, nodeUniform6_sampler, nodeVar445 );

							if ( nodeConst185 ) {

								let nodeConst202 = ( ( ( nodeConst195 - ( nodeConst194 * 0.5 ) ) / 0.5 ) + 1.0 );
								let nodeConst204 = ( ( ( nodeConst197 - 1.55 ) / 0.5 ) + 0.5 );
								nodeVar451 = ( ( ( ( step( 0.0, nodeConst202 ) * step( nodeConst202, 1.999 ) ) * step( abs( ( fract( nodeConst202 ) - 0.5 ) ), 0.44 ) ) * step( 0.0, nodeConst204 ) ) * step( nodeConst204, 1.0 ) );

							} else {


								if ( nodeConst189 ) {


									if ( ( nodeConst190 < 1.45 ) ) {

										nodeVar453 = 1.0;

									} else {


										if ( ( nodeConst190 < 2.4 ) ) {

											nodeVar454 = 2.0;

										} else {

											nodeVar454 = 4.0;

										}

										nodeVar453 = nodeVar454;

									}

									let nodeConst207 = ( nodeConst190 / nodeVar453 );
									let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
									nodeVar452 = ( ( ( nodeConst188 - 0.5 ) / nodeConst208 ) + 0.5 );

								} else {


									if ( nodeConst189 ) {

										nodeVar455 = ( 1.0 - nodeConst196 );

									} else {

										nodeVar455 = nodeConst188;

									}


									if ( ( nodeConst190 < 1.45 ) ) {

										nodeVar456 = 1.0;

									} else {


										if ( ( nodeConst190 < 2.4 ) ) {

											nodeVar457 = 2.0;

										} else {

											nodeVar457 = 4.0;

										}

										nodeVar456 = nodeVar457;

									}

									let nodeConst205 = ( clamp( nodeVar455, 0.0, 0.999 ) * nodeVar456 );
									let nodeConst207 = ( nodeConst190 / nodeVar456 );
									let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
									let nodeConst209 = ( ( ( ( fract( nodeConst205 ) - 0.5 ) * nodeConst207 ) / nodeConst208 ) + 0.5 );
									nodeVar452 = nodeConst209;

								}


								if ( nodeConst189 ) {


									if ( nodeConst189 ) {

										nodeVar459 = ( 1.0 - nodeConst196 );

									} else {

										nodeVar459 = nodeConst188;

									}


									if ( ( nodeConst190 < 1.45 ) ) {

										nodeVar460 = 1.0;

									} else {


										if ( ( nodeConst190 < 2.4 ) ) {

											nodeVar461 = 2.0;

										} else {

											nodeVar461 = 4.0;

										}

										nodeVar460 = nodeVar461;

									}

									let nodeConst205 = ( clamp( nodeVar459, 0.0, 0.999 ) * nodeVar460 );
									let nodeConst207 = ( nodeConst190 / nodeVar460 );
									let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
									let nodeConst209 = ( ( ( ( fract( nodeConst205 ) - 0.5 ) * nodeConst207 ) / nodeConst208 ) + 0.5 );
									nodeVar458 = ( 1.0 - nodeConst209 );

								} else {


									if ( ( nodeConst190 < 1.45 ) ) {

										nodeVar462 = 1.0;

									} else {


										if ( ( nodeConst190 < 2.4 ) ) {

											nodeVar463 = 2.0;

										} else {

											nodeVar463 = 4.0;

										}

										nodeVar462 = nodeVar463;

									}

									let nodeConst207 = ( nodeConst190 / nodeVar462 );
									let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
									nodeVar458 = ( ( ( nodeConst196 - 0.5 ) / nodeConst208 ) + 0.5 );

								}

								nodeVar451 = ( ( ( ( step( 0.0, nodeVar452 ) * step( nodeVar452, 1.0 ) ) * step( 0.0, nodeVar458 ) ) * step( nodeVar458, 1.0 ) ) * step( 0.5, nodeConst186 ) );

							}

							let nodeConst210 = ( nodeVar113.x * nodeVar451 );
							let nodeConst211 = fract( ( nodeConst197 / 0.115 ) );

							if ( ( nodeConst5.x > nodeConst5.z ) ) {

								nodeVar464 = v_positionWorld.z;

							} else {

								nodeVar464 = v_positionWorld.x;

							}

							let nodeConst212 = smoothstep( 0.09, 0.025, max( fwidth( nodeVar464 ), fwidth( v_positionWorld.y ) ) );
							nodeVar8 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 0.37 ) ) + vec2<f32>( 0.53, 0.29 ) ) );
							let nodeConst9 = smoothstep( 45.0, 6.0, length( ( v_positionWorld - render.cameraPosition ) ) );
							nodeVar9 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 1.9 ) ) + vec2<f32>( 0.17, 0.71 ) ) );
							let nodeConst10 = smoothstep( 18.0, 4.0, length( ( v_positionWorld - render.cameraPosition ) ) );
							let nodeConst11 = smoothstep( 0.4, 0.68, ( ( ( nodeVar3.x * 0.6 ) + ( nodeVar4.x * 0.4 ) ) + ( ( ( ( nodeVar8.y - 0.5 ) * nodeConst9 ) + ( ( nodeVar9.x - 0.5 ) * nodeConst10 ) ) * 0.2 ) ) );
							nodeVar99 = vec4<f32>( ( mix( ( mix( mix( nodeVar440, mix( vec3<f32>( 0.15, 0.06, 0.028 ), vec3<f32>( 0.24, 0.11, 0.045 ), nodeConst200 ), ( nodeConst201 * 0.85 ) ), vec3<f32>( 0.42, 0.39, 0.31 ), ( ( nodeConst210 * 0.75 ) * ( 1.0 - ( nodeConst201 * 0.8 ) ) ) ) * vec3<f32>( mix( 0.86, mix( 0.55, 1.12, ( smoothstep( 0.05, 0.5, nodeConst211 ) * smoothstep( 1.0, 0.8, nodeConst211 ) ) ), nodeConst212 ) ) ), vec3<f32>( 0.05, 0.048, 0.045 ), step( nodeConst197, 0.13 ) ) * vec3<f32>( ( 1.0 - ( nodeConst11 * 0.45 ) ) ) ), 0.0 );
							

						} else {

							let nodeConst213 = ( fn5( u32( ( nodeConst198 + 12.0 ) ) ) + 2.1 );
							let nodeConst214 = normalize( ( v_positionWorld - render.cameraPosition ) );
							let nodeConst215 = max( ( - dot( nodeConst214, normalWorldGeometry ) ), 0.06 );
							let nodeConst216 = ( nodeConst213 / nodeConst215 );
							let nodeConst217 = dot( nodeConst214, vec3<f32>( normalWorldGeometry.z, 0.0, ( - normalWorldGeometry.x ) ) );

							if ( ( nodeConst217 > 0.0 ) ) {

								nodeVar466 = ( ( nodeConst194 - 0.11 ) - nodeConst195 );

							} else {

								nodeVar466 = ( nodeConst195 - 0.11 );

							}

							let nodeConst218 = ( nodeVar466 / max( abs( nodeConst217 ), 0.001 ) );

							if ( ( nodeConst214.y > 0.0 ) ) {

								nodeVar467 = ( 2.85 - nodeConst197 );

							} else {

								nodeVar467 = nodeConst197;

							}

							let nodeConst219 = ( nodeVar467 / max( abs( nodeConst214.y ), 0.001 ) );

							if ( ( nodeConst216 < min( nodeConst218, nodeConst219 ) ) ) {

								let nodeConst220 = min( nodeConst216, min( nodeConst218, nodeConst219 ) );
								let nodeConst221 = vec3<f32>( ( nodeConst195 + ( nodeConst217 * nodeConst220 ) ), ( nodeConst197 + ( nodeConst214.y * nodeConst220 ) ), ( nodeConst215 * nodeConst220 ) );
								let nodeConst222 = ( nodeConst221.y / 0.42 );
								let nodeConst223 = ( fract( nodeConst222 ) - 0.1 );
								let nodeConst224 = floor( nodeConst222 );
								let nodeConst225 = ( ( nodeConst221.x / 0.17 ) + ( fn5( u32( ( nodeConst224 + nodeConst198 ) ) ) * 3.0 ) );
								let nodeConst226 = fn5( u32( ( ( ( floor( ( nodeConst225 / 3.4 ) ) + ( nodeConst224 * 57.0 ) ) + ( nodeConst198 * 7.0 ) ) + 1000.0 ) ) );
								let nodeConst227 = fn5( u32( ( nodeConst226 * 977.0 ) ) );

								if ( ( nodeConst227 < 0.4 ) ) {

									nodeVar468 = vec3<f32>( 0.34, 0.09, 0.05 );

								} else {


									if ( ( nodeConst227 < 0.55 ) ) {

										nodeVar469 = vec3<f32>( 0.4, 0.27, 0.08 );

									} else {


										if ( ( nodeConst227 < 0.72 ) ) {

											nodeVar470 = vec3<f32>( 0.12, 0.2, 0.12 );

										} else {


											if ( ( nodeConst227 < 0.88 ) ) {

												nodeVar471 = vec3<f32>( 0.42, 0.36, 0.25 );

											} else {

												nodeVar471 = vec3<f32>( 0.1, 0.17, 0.22 );

											}

											nodeVar470 = nodeVar471;

										}

										nodeVar469 = nodeVar470;

									}

									nodeVar468 = nodeVar469;

								}

								let nodeConst228 = abs( ( fract( nodeConst225 ) - 0.5 ) );

								if ( ( nodeConst5.x > nodeConst5.z ) ) {

									nodeVar472 = v_positionWorld.z;

								} else {

									nodeVar472 = v_positionWorld.x;

								}

								let nodeConst212 = smoothstep( 0.09, 0.025, max( fwidth( nodeVar472 ), fwidth( v_positionWorld.y ) ) );
								nodeVar465 = mix( vec3<f32>( 0.14, 0.095, 0.06 ), mix( mix( ( vec3<f32>( 0.1, 0.068, 0.042 ) * vec3<f32>( ( ( smoothstep( 0.9, 0.2, nodeConst223 ) * 0.7 ) + 0.45 ) ) ), ( ( nodeVar468 * vec3<f32>( 0.75 ) ) * vec3<f32>( ( ( nodeConst228 * -1.1 ) + 1.15 ) ) ), ( ( ( ( ( step( 0.0, nodeConst223 ) * step( nodeConst223, ( ( ( nodeConst226 * 0.4 ) + 0.34 ) - ( ( ( nodeConst228 * nodeConst228 ) * nodeConst228 ) * 1.6 ) ) ) ) * step( nodeConst228, ( ( nodeConst226 * 0.12 ) + 0.32 ) ) ) * step( 0.2, nodeConst227 ) ) * step( 0.07, fn5( u32( ( ( floor( nodeConst225 ) + ( nodeConst224 * 31.0 ) ) + nodeConst198 ) ) ) ) ) * step( 0.5, nodeConst224 ) ) ), vec3<f32>( 0.17, 0.1, 0.05 ), step( nodeConst223, 0.0 ) ), nodeConst212 );

							} else {


								if ( ( nodeConst218 < nodeConst219 ) ) {

									nodeVar473 = vec3<f32>( 0.2, 0.17, 0.125 );

								} else {


									if ( ( nodeConst214.y > 0.0 ) ) {

										nodeVar474 = vec3<f32>( 0.11, 0.095, 0.075 );

									} else {

										nodeVar474 = vec3<f32>( 0.13, 0.105, 0.085 );

									}

									nodeVar473 = nodeVar474;

								}

								nodeVar465 = nodeVar473;

							}

							nodeVar138 = nodeVar465;
							let nodeConst220 = min( nodeConst216, min( nodeConst218, nodeConst219 ) );
							let nodeConst221 = vec3<f32>( ( nodeConst195 + ( nodeConst217 * nodeConst220 ) ), ( nodeConst197 + ( nodeConst214.y * nodeConst220 ) ), ( nodeConst215 * nodeConst220 ) );
							let nodeConst229 = vec3<f32>( ( nodeConst194 * ( ( fn5( u32( ( nodeConst198 + 15.0 ) ) ) * 0.4 ) + 0.3 ) ), 2.3, ( nodeConst213 * 0.55 ) );
							let nodeConst230 = ( nodeConst221 - nodeConst229 );
							let nodeConst231 = dot( nodeConst230, nodeConst230 );
							nodeVar139 = ( 1.5 / ( ( ( ( nodeConst231 * nodeConst231 ) * 0.55 ) + nodeConst231 ) + 0.4 ) );
							let nodeConst232 = ( ( ( fn5( u32( ( nodeConst198 + 21.0 ) ) ) * 0.4 ) + 0.85 ) / nodeConst215 );
							let nodeConst233 = abs( ( ( nodeConst195 + ( nodeConst217 * nodeConst232 ) ) - ( nodeConst194 * ( ( fn5( u32( ( nodeConst198 + 22.0 ) ) ) * 0.45 ) + 0.2 ) ) ) );
							let nodeConst234 = ( nodeConst233 / 0.1 );
							let nodeConst235 = ( nodeConst197 + ( nodeConst214.y * nodeConst232 ) );
							let nodeConst236 = ( ( nodeConst235 - 1.58 ) / 0.135 );
							let nodeConst237 = ( ( max( step( ( ( nodeConst234 * nodeConst234 ) + ( nodeConst236 * nodeConst236 ) ), 1.0 ), step( nodeConst233, ( mix( 0.17, 0.23, smoothstep( 0.9, 1.3, nodeConst235 ) ) * smoothstep( 1.47, 1.36, nodeConst235 ) ) ) ) * step( nodeConst232, nodeConst220 ) ) * step( 0.25, fn5( u32( ( nodeConst198 + 23.0 ) ) ) ) );
							nodeVar138 = mix( nodeVar138, vec3<f32>( 0.07, 0.06, 0.06 ), nodeConst237 );
							nodeVar139 = mix( nodeVar139, 0.45, nodeConst237 );
							let nodeConst238 = ( 0.35 / nodeConst215 );
							let nodeConst239 = ( nodeConst197 + ( nodeConst214.y * nodeConst238 ) );
							let nodeConst240 = step( 0.8500000000000001, nodeConst239 );
							let nodeConst241 = ( ( step( nodeConst239, 0.92 ) * step( ( nodeConst195 + ( nodeConst217 * nodeConst238 ) ), ( nodeConst194 - 1.0 ) ) ) * step( nodeConst238, nodeConst220 ) );
							nodeVar138 = mix( nodeVar138, mix( vec3<f32>( 0.11, 0.06, 0.035 ), vec3<f32>( 0.3, 0.24, 0.17 ), nodeConst240 ), nodeConst241 );
							nodeVar139 = mix( nodeVar139, mix( 0.16, 1.0, nodeConst240 ), nodeConst241 );
							let nodeConst242 = ( nodeConst229.z / nodeConst215 );
							let nodeConst243 = ( ( nodeConst195 + ( nodeConst217 * nodeConst242 ) ) - nodeConst229.x );
							let nodeConst244 = ( ( nodeConst197 + ( nodeConst214.y * nodeConst242 ) ) - nodeConst229.y );
							let nodeConst245 = ( step( ( ( nodeConst243 * nodeConst243 ) + ( nodeConst244 * nodeConst244 ) ), 0.006 ) * step( nodeConst242, nodeConst220 ) );
							nodeVar99 = vec4<f32>( mix( nodeVar138, vec3<f32>( 1.0, 1.0, 1.0 ), nodeConst245 ), max( mix( nodeVar139, 4.0, nodeConst245 ), 0.02 ) );
							

						}

						

					}

					let nodeConst198 = ( ( ( nodeConst187 * 11.0 ) + ( floor( nodeConst193 ) * 3.0 ) ) + tsl_mod_float( nodeConst187, 7.0 ) );
					nodeVar437 = ( ( ( nodeVar99.xyz * vec3<f32>( nodeVar99.w ) ) * mix( mix( vec3<f32>( 1.0, 0.52, 0.2 ), vec3<f32>( 1.0, 0.68, 0.38 ), fn5( u32( ( nodeConst198 + 31.0 ) ) ) ), vec3<f32>( 0.62, 0.86, 1.0 ), step( 0.8, fn5( u32( ( nodeConst198 + 47.0 ) ) ) ) ) ) * vec3<f32>( 4.2 ) );

				} else {


					if ( ( nodeConst3 == 20.0 ) ) {

						let nodeConst80 = ( nodeVarying9 * vec4<f32>( 255.0 ) );
						let nodeConst187 = floor( ( nodeConst80.z / 4.0 ) );
						let nodeConst186 = floor( ( nodeConst80.w / 4.0 ) );
						let nodeConst246 = fn5( u32( ( ( nodeConst187 * 17.0 ) + nodeConst186 ) ) );
						let nodeConst247 = step( nodeConst246, 0.42 );

						if ( ( nodeConst247 > 0.5 ) ) {

							let nodeConst248 = fn5( u32( ( ( ( nodeConst187 * 3.0 ) + ( nodeConst186 * 7.0 ) ) + 40.0 ) ) );

							if ( ( nodeConst248 < 0.3 ) ) {

								nodeVar477 = vec3<f32>( 1.0, 0.36, 0.08 );

							} else {


								if ( ( nodeConst248 < 0.5 ) ) {

									nodeVar478 = vec3<f32>( 1.0, 0.1, 0.05 );

								} else {


									if ( ( nodeConst248 < 0.62 ) ) {

										nodeVar479 = vec3<f32>( 0.16, 0.8, 0.62 );

									} else {

										nodeVar479 = nodeUniform5.value[ i32( floor( ( nodeConst80.y + 0.5 ) ) ) ].xyz;

									}

									nodeVar478 = nodeVar479;

								}

								nodeVar477 = nodeVar478;

							}


							if ( nodeConst185 ) {

								let nodeConst188 = ( ( ( nodeConst80.z - ( nodeConst187 * 4.0 ) ) - 1.0 ) * 0.5 );
								let nodeConst189 = ( nodeConst186 > 31.5 );

								if ( nodeConst189 ) {

									nodeVar481 = 32.0;

								} else {

									nodeVar481 = 0.0;

								}

								let nodeConst190 = max( ( ( nodeConst186 - nodeVar481 ) / 6.0 ), 1.0 );
								let nodeConst191 = ( nodeConst190 * 3.4 );
								let nodeConst192 = max( floor( ( ( nodeConst191 / 2.7 ) + 0.5 ) ), 1.0 );
								let nodeConst193 = ( clamp( nodeConst188, 0.0, 0.9999 ) * nodeConst192 );
								let nodeConst198 = ( ( ( nodeConst187 * 11.0 ) + ( floor( nodeConst193 ) * 3.0 ) ) + tsl_mod_float( nodeConst187, 7.0 ) );
								let nodeConst194 = ( nodeConst191 / nodeConst192 );
								let nodeConst195 = ( fract( nodeConst193 ) * nodeConst194 );
								let nodeConst202 = ( ( ( nodeConst195 - ( nodeConst194 * 0.5 ) ) / 0.5 ) + 1.0 );
								let nodeConst203 = floor( ( fn5( u32( ( ( ( nodeConst198 * 5.0 ) + ( floor( nodeConst202 ) * 3.0 ) ) + 200.0 ) ) ) * 7.99 ) );
								let nodeConst196 = ( ( ( nodeConst80.w - ( nodeConst186 * 4.0 ) ) - 1.0 ) * 0.5 );
								let nodeConst197 = ( nodeConst196 * 3.4 );
								let nodeConst204 = ( ( ( nodeConst197 - 1.55 ) / 0.5 ) + 0.5 );
								nodeVar480 = vec2<f32>( ( ( tsl_mod_float( nodeConst203, 4.0 ) + fract( nodeConst202 ) ) / 4.0 ), ( 1.0 - ( ( ( floor( ( nodeConst203 / 4.0 ) ) + 8.0 ) + ( 1.0 - nodeConst204 ) ) / 10.0 ) ) );

							} else {

								let nodeConst189 = ( nodeConst186 > 31.5 );

								if ( nodeConst189 ) {

									nodeVar483 = 32.0;

								} else {

									nodeVar483 = 0.0;

								}

								let nodeConst190 = max( ( ( nodeConst186 - nodeVar483 ) / 6.0 ), 1.0 );

								if ( ( nodeConst190 < 1.45 ) ) {

									nodeVar482 = 1.0;

								} else {


									if ( ( nodeConst190 < 2.4 ) ) {

										nodeVar484 = 2.0;

									} else {

										nodeVar484 = 4.0;

									}

									nodeVar482 = nodeVar484;

								}


								if ( nodeConst189 ) {

									let nodeConst196 = ( ( ( nodeConst80.w - ( nodeConst186 * 4.0 ) ) - 1.0 ) * 0.5 );
									nodeVar485 = ( 1.0 - nodeConst196 );

								} else {

									let nodeConst188 = ( ( ( nodeConst80.z - ( nodeConst187 * 4.0 ) ) - 1.0 ) * 0.5 );
									nodeVar485 = nodeConst188;

								}

								let nodeConst205 = ( clamp( nodeVar485, 0.0, 0.999 ) * nodeVar482 );
								let nodeConst206 = floor( nodeConst205 );

								if ( nodeConst189 ) {

									let nodeConst188 = ( ( ( nodeConst80.z - ( nodeConst187 * 4.0 ) ) - 1.0 ) * 0.5 );
									let nodeConst207 = ( nodeConst190 / nodeVar482 );
									let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
									nodeVar486 = ( ( ( nodeConst188 - 0.5 ) / nodeConst208 ) + 0.5 );

								} else {

									let nodeConst207 = ( nodeConst190 / nodeVar482 );
									let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
									let nodeConst209 = ( ( ( ( fract( nodeConst205 ) - 0.5 ) * nodeConst207 ) / nodeConst208 ) + 0.5 );
									nodeVar486 = nodeConst209;

								}


								if ( nodeConst189 ) {

									let nodeConst207 = ( nodeConst190 / nodeVar482 );
									let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
									let nodeConst209 = ( ( ( ( fract( nodeConst205 ) - 0.5 ) * nodeConst207 ) / nodeConst208 ) + 0.5 );
									nodeVar487 = ( 1.0 - nodeConst209 );

								} else {

									let nodeConst196 = ( ( ( nodeConst80.w - ( nodeConst186 * 4.0 ) ) - 1.0 ) * 0.5 );
									let nodeConst207 = ( nodeConst190 / nodeVar482 );
									let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
									nodeVar487 = ( ( ( nodeConst196 - 0.5 ) / nodeConst208 ) + 0.5 );

								}

								nodeVar480 = vec2<f32>( ( ( ( ( 4.0 - nodeVar482 ) + nodeConst206 ) + nodeVar486 ) / 4.0 ), ( 1.0 - ( ( tsl_mod_float( nodeConst187, 8.0 ) + ( 1.0 - nodeVar487 ) ) / 10.0 ) ) );

							}

							nodeVar113 = textureSample( nodeUniform6, nodeUniform6_sampler, nodeVar480 );

							if ( nodeConst185 ) {

								let nodeConst188 = ( ( ( nodeConst80.z - ( nodeConst187 * 4.0 ) ) - 1.0 ) * 0.5 );
								let nodeConst189 = ( nodeConst186 > 31.5 );

								if ( nodeConst189 ) {

									nodeVar489 = 32.0;

								} else {

									nodeVar489 = 0.0;

								}

								let nodeConst190 = max( ( ( nodeConst186 - nodeVar489 ) / 6.0 ), 1.0 );
								let nodeConst191 = ( nodeConst190 * 3.4 );
								let nodeConst192 = max( floor( ( ( nodeConst191 / 2.7 ) + 0.5 ) ), 1.0 );
								let nodeConst193 = ( clamp( nodeConst188, 0.0, 0.9999 ) * nodeConst192 );
								let nodeConst194 = ( nodeConst191 / nodeConst192 );
								let nodeConst195 = ( fract( nodeConst193 ) * nodeConst194 );
								let nodeConst202 = ( ( ( nodeConst195 - ( nodeConst194 * 0.5 ) ) / 0.5 ) + 1.0 );
								let nodeConst196 = ( ( ( nodeConst80.w - ( nodeConst186 * 4.0 ) ) - 1.0 ) * 0.5 );
								let nodeConst197 = ( nodeConst196 * 3.4 );
								let nodeConst204 = ( ( ( nodeConst197 - 1.55 ) / 0.5 ) + 0.5 );
								nodeVar488 = ( ( ( ( step( 0.0, nodeConst202 ) * step( nodeConst202, 1.999 ) ) * step( abs( ( fract( nodeConst202 ) - 0.5 ) ), 0.44 ) ) * step( 0.0, nodeConst204 ) ) * step( nodeConst204, 1.0 ) );

							} else {

								let nodeConst189 = ( nodeConst186 > 31.5 );

								if ( nodeConst189 ) {

									let nodeConst188 = ( ( ( nodeConst80.z - ( nodeConst187 * 4.0 ) ) - 1.0 ) * 0.5 );

									if ( nodeConst189 ) {

										nodeVar491 = 32.0;

									} else {

										nodeVar491 = 0.0;

									}

									let nodeConst190 = max( ( ( nodeConst186 - nodeVar491 ) / 6.0 ), 1.0 );

									if ( ( nodeConst190 < 1.45 ) ) {

										nodeVar492 = 1.0;

									} else {


										if ( ( nodeConst190 < 2.4 ) ) {

											nodeVar493 = 2.0;

										} else {

											nodeVar493 = 4.0;

										}

										nodeVar492 = nodeVar493;

									}

									let nodeConst207 = ( nodeConst190 / nodeVar492 );
									let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
									nodeVar490 = ( ( ( nodeConst188 - 0.5 ) / nodeConst208 ) + 0.5 );

								} else {


									if ( nodeConst189 ) {

										let nodeConst196 = ( ( ( nodeConst80.w - ( nodeConst186 * 4.0 ) ) - 1.0 ) * 0.5 );
										nodeVar494 = ( 1.0 - nodeConst196 );

									} else {

										let nodeConst188 = ( ( ( nodeConst80.z - ( nodeConst187 * 4.0 ) ) - 1.0 ) * 0.5 );
										nodeVar494 = nodeConst188;

									}


									if ( nodeConst189 ) {

										nodeVar496 = 32.0;

									} else {

										nodeVar496 = 0.0;

									}

									let nodeConst190 = max( ( ( nodeConst186 - nodeVar496 ) / 6.0 ), 1.0 );

									if ( ( nodeConst190 < 1.45 ) ) {

										nodeVar495 = 1.0;

									} else {


										if ( ( nodeConst190 < 2.4 ) ) {

											nodeVar497 = 2.0;

										} else {

											nodeVar497 = 4.0;

										}

										nodeVar495 = nodeVar497;

									}

									let nodeConst205 = ( clamp( nodeVar494, 0.0, 0.999 ) * nodeVar495 );
									let nodeConst207 = ( nodeConst190 / nodeVar495 );
									let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
									let nodeConst209 = ( ( ( ( fract( nodeConst205 ) - 0.5 ) * nodeConst207 ) / nodeConst208 ) + 0.5 );
									nodeVar490 = nodeConst209;

								}


								if ( nodeConst189 ) {


									if ( nodeConst189 ) {

										let nodeConst196 = ( ( ( nodeConst80.w - ( nodeConst186 * 4.0 ) ) - 1.0 ) * 0.5 );
										nodeVar499 = ( 1.0 - nodeConst196 );

									} else {

										let nodeConst188 = ( ( ( nodeConst80.z - ( nodeConst187 * 4.0 ) ) - 1.0 ) * 0.5 );
										nodeVar499 = nodeConst188;

									}


									if ( nodeConst189 ) {

										nodeVar501 = 32.0;

									} else {

										nodeVar501 = 0.0;

									}

									let nodeConst190 = max( ( ( nodeConst186 - nodeVar501 ) / 6.0 ), 1.0 );

									if ( ( nodeConst190 < 1.45 ) ) {

										nodeVar500 = 1.0;

									} else {


										if ( ( nodeConst190 < 2.4 ) ) {

											nodeVar502 = 2.0;

										} else {

											nodeVar502 = 4.0;

										}

										nodeVar500 = nodeVar502;

									}

									let nodeConst205 = ( clamp( nodeVar499, 0.0, 0.999 ) * nodeVar500 );
									let nodeConst207 = ( nodeConst190 / nodeVar500 );
									let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
									let nodeConst209 = ( ( ( ( fract( nodeConst205 ) - 0.5 ) * nodeConst207 ) / nodeConst208 ) + 0.5 );
									nodeVar498 = ( 1.0 - nodeConst209 );

								} else {

									let nodeConst196 = ( ( ( nodeConst80.w - ( nodeConst186 * 4.0 ) ) - 1.0 ) * 0.5 );

									if ( nodeConst189 ) {

										nodeVar503 = 32.0;

									} else {

										nodeVar503 = 0.0;

									}

									let nodeConst190 = max( ( ( nodeConst186 - nodeVar503 ) / 6.0 ), 1.0 );

									if ( ( nodeConst190 < 1.45 ) ) {

										nodeVar504 = 1.0;

									} else {


										if ( ( nodeConst190 < 2.4 ) ) {

											nodeVar505 = 2.0;

										} else {

											nodeVar505 = 4.0;

										}

										nodeVar504 = nodeVar505;

									}

									let nodeConst207 = ( nodeConst190 / nodeVar504 );
									let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
									nodeVar498 = ( ( ( nodeConst196 - 0.5 ) / nodeConst208 ) + 0.5 );

								}

								nodeVar488 = ( ( ( ( step( 0.0, nodeVar490 ) * step( nodeVar490, 1.0 ) ) * step( 0.0, nodeVar498 ) ) * step( nodeVar498, 1.0 ) ) * step( 0.5, nodeConst186 ) );

							}

							let nodeConst210 = ( nodeVar113.x * nodeVar488 );
							let nodeConst189 = ( nodeConst186 > 31.5 );

							if ( nodeConst189 ) {

								let nodeConst196 = ( ( ( nodeConst80.w - ( nodeConst186 * 4.0 ) ) - 1.0 ) * 0.5 );
								nodeVar506 = ( 1.0 - nodeConst196 );

							} else {

								let nodeConst188 = ( ( ( nodeConst80.z - ( nodeConst187 * 4.0 ) ) - 1.0 ) * 0.5 );
								nodeVar506 = nodeConst188;

							}


							if ( nodeConst189 ) {

								nodeVar508 = 32.0;

							} else {

								nodeVar508 = 0.0;

							}

							let nodeConst190 = max( ( ( nodeConst186 - nodeVar508 ) / 6.0 ), 1.0 );

							if ( ( nodeConst190 < 1.45 ) ) {

								nodeVar507 = 1.0;

							} else {


								if ( ( nodeConst190 < 2.4 ) ) {

									nodeVar509 = 2.0;

								} else {

									nodeVar509 = 4.0;

								}

								nodeVar507 = nodeVar509;

							}

							let nodeConst205 = ( clamp( nodeVar506, 0.0, 0.999 ) * nodeVar507 );
							let nodeConst206 = floor( nodeConst205 );
							nodeVar476 = ( ( ( nodeVar477 * vec3<f32>( nodeConst210 ) ) * vec3<f32>( ( 1.0 - ( step( 0.8, fn5( u32( ( ( ( nodeConst187 * 5.0 ) + nodeConst206 ) + 90.0 ) ) ) ) * 0.95 ) ) ) ) * vec3<f32>( 4.2 ) );

						} else {


							if ( nodeConst185 ) {

								let nodeConst188 = ( ( ( nodeConst80.z - ( nodeConst187 * 4.0 ) ) - 1.0 ) * 0.5 );
								let nodeConst189 = ( nodeConst186 > 31.5 );

								if ( nodeConst189 ) {

									nodeVar511 = 32.0;

								} else {

									nodeVar511 = 0.0;

								}

								let nodeConst190 = max( ( ( nodeConst186 - nodeVar511 ) / 6.0 ), 1.0 );
								let nodeConst191 = ( nodeConst190 * 3.4 );
								let nodeConst192 = max( floor( ( ( nodeConst191 / 2.7 ) + 0.5 ) ), 1.0 );
								let nodeConst193 = ( clamp( nodeConst188, 0.0, 0.9999 ) * nodeConst192 );
								let nodeConst198 = ( ( ( nodeConst187 * 11.0 ) + ( floor( nodeConst193 ) * 3.0 ) ) + tsl_mod_float( nodeConst187, 7.0 ) );
								let nodeConst194 = ( nodeConst191 / nodeConst192 );
								let nodeConst195 = ( fract( nodeConst193 ) * nodeConst194 );
								let nodeConst202 = ( ( ( nodeConst195 - ( nodeConst194 * 0.5 ) ) / 0.5 ) + 1.0 );
								let nodeConst203 = floor( ( fn5( u32( ( ( ( nodeConst198 * 5.0 ) + ( floor( nodeConst202 ) * 3.0 ) ) + 200.0 ) ) ) * 7.99 ) );
								let nodeConst196 = ( ( ( nodeConst80.w - ( nodeConst186 * 4.0 ) ) - 1.0 ) * 0.5 );
								let nodeConst197 = ( nodeConst196 * 3.4 );
								let nodeConst204 = ( ( ( nodeConst197 - 1.55 ) / 0.5 ) + 0.5 );
								nodeVar510 = vec2<f32>( ( ( tsl_mod_float( nodeConst203, 4.0 ) + fract( nodeConst202 ) ) / 4.0 ), ( 1.0 - ( ( ( floor( ( nodeConst203 / 4.0 ) ) + 8.0 ) + ( 1.0 - nodeConst204 ) ) / 10.0 ) ) );

							} else {

								let nodeConst189 = ( nodeConst186 > 31.5 );

								if ( nodeConst189 ) {

									nodeVar513 = 32.0;

								} else {

									nodeVar513 = 0.0;

								}

								let nodeConst190 = max( ( ( nodeConst186 - nodeVar513 ) / 6.0 ), 1.0 );

								if ( ( nodeConst190 < 1.45 ) ) {

									nodeVar512 = 1.0;

								} else {


									if ( ( nodeConst190 < 2.4 ) ) {

										nodeVar514 = 2.0;

									} else {

										nodeVar514 = 4.0;

									}

									nodeVar512 = nodeVar514;

								}


								if ( nodeConst189 ) {

									let nodeConst196 = ( ( ( nodeConst80.w - ( nodeConst186 * 4.0 ) ) - 1.0 ) * 0.5 );
									nodeVar515 = ( 1.0 - nodeConst196 );

								} else {

									let nodeConst188 = ( ( ( nodeConst80.z - ( nodeConst187 * 4.0 ) ) - 1.0 ) * 0.5 );
									nodeVar515 = nodeConst188;

								}

								let nodeConst205 = ( clamp( nodeVar515, 0.0, 0.999 ) * nodeVar512 );
								let nodeConst206 = floor( nodeConst205 );

								if ( nodeConst189 ) {

									let nodeConst188 = ( ( ( nodeConst80.z - ( nodeConst187 * 4.0 ) ) - 1.0 ) * 0.5 );
									let nodeConst207 = ( nodeConst190 / nodeVar512 );
									let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
									nodeVar516 = ( ( ( nodeConst188 - 0.5 ) / nodeConst208 ) + 0.5 );

								} else {

									let nodeConst207 = ( nodeConst190 / nodeVar512 );
									let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
									let nodeConst209 = ( ( ( ( fract( nodeConst205 ) - 0.5 ) * nodeConst207 ) / nodeConst208 ) + 0.5 );
									nodeVar516 = nodeConst209;

								}


								if ( nodeConst189 ) {

									let nodeConst207 = ( nodeConst190 / nodeVar512 );
									let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
									let nodeConst209 = ( ( ( ( fract( nodeConst205 ) - 0.5 ) * nodeConst207 ) / nodeConst208 ) + 0.5 );
									nodeVar517 = ( 1.0 - nodeConst209 );

								} else {

									let nodeConst196 = ( ( ( nodeConst80.w - ( nodeConst186 * 4.0 ) ) - 1.0 ) * 0.5 );
									let nodeConst207 = ( nodeConst190 / nodeVar512 );
									let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
									nodeVar517 = ( ( ( nodeConst196 - 0.5 ) / nodeConst208 ) + 0.5 );

								}

								nodeVar510 = vec2<f32>( ( ( ( ( 4.0 - nodeVar512 ) + nodeConst206 ) + nodeVar516 ) / 4.0 ), ( 1.0 - ( ( tsl_mod_float( nodeConst187, 8.0 ) + ( 1.0 - nodeVar517 ) ) / 10.0 ) ) );

							}

							nodeVar113 = textureSample( nodeUniform6, nodeUniform6_sampler, nodeVar510 );

							if ( nodeConst185 ) {

								let nodeConst188 = ( ( ( nodeConst80.z - ( nodeConst187 * 4.0 ) ) - 1.0 ) * 0.5 );
								let nodeConst189 = ( nodeConst186 > 31.5 );

								if ( nodeConst189 ) {

									nodeVar519 = 32.0;

								} else {

									nodeVar519 = 0.0;

								}

								let nodeConst190 = max( ( ( nodeConst186 - nodeVar519 ) / 6.0 ), 1.0 );
								let nodeConst191 = ( nodeConst190 * 3.4 );
								let nodeConst192 = max( floor( ( ( nodeConst191 / 2.7 ) + 0.5 ) ), 1.0 );
								let nodeConst193 = ( clamp( nodeConst188, 0.0, 0.9999 ) * nodeConst192 );
								let nodeConst194 = ( nodeConst191 / nodeConst192 );
								let nodeConst195 = ( fract( nodeConst193 ) * nodeConst194 );
								let nodeConst202 = ( ( ( nodeConst195 - ( nodeConst194 * 0.5 ) ) / 0.5 ) + 1.0 );
								let nodeConst196 = ( ( ( nodeConst80.w - ( nodeConst186 * 4.0 ) ) - 1.0 ) * 0.5 );
								let nodeConst197 = ( nodeConst196 * 3.4 );
								let nodeConst204 = ( ( ( nodeConst197 - 1.55 ) / 0.5 ) + 0.5 );
								nodeVar518 = ( ( ( ( step( 0.0, nodeConst202 ) * step( nodeConst202, 1.999 ) ) * step( abs( ( fract( nodeConst202 ) - 0.5 ) ), 0.44 ) ) * step( 0.0, nodeConst204 ) ) * step( nodeConst204, 1.0 ) );

							} else {

								let nodeConst189 = ( nodeConst186 > 31.5 );

								if ( nodeConst189 ) {

									let nodeConst188 = ( ( ( nodeConst80.z - ( nodeConst187 * 4.0 ) ) - 1.0 ) * 0.5 );

									if ( nodeConst189 ) {

										nodeVar521 = 32.0;

									} else {

										nodeVar521 = 0.0;

									}

									let nodeConst190 = max( ( ( nodeConst186 - nodeVar521 ) / 6.0 ), 1.0 );

									if ( ( nodeConst190 < 1.45 ) ) {

										nodeVar522 = 1.0;

									} else {


										if ( ( nodeConst190 < 2.4 ) ) {

											nodeVar523 = 2.0;

										} else {

											nodeVar523 = 4.0;

										}

										nodeVar522 = nodeVar523;

									}

									let nodeConst207 = ( nodeConst190 / nodeVar522 );
									let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
									nodeVar520 = ( ( ( nodeConst188 - 0.5 ) / nodeConst208 ) + 0.5 );

								} else {


									if ( nodeConst189 ) {

										let nodeConst196 = ( ( ( nodeConst80.w - ( nodeConst186 * 4.0 ) ) - 1.0 ) * 0.5 );
										nodeVar524 = ( 1.0 - nodeConst196 );

									} else {

										let nodeConst188 = ( ( ( nodeConst80.z - ( nodeConst187 * 4.0 ) ) - 1.0 ) * 0.5 );
										nodeVar524 = nodeConst188;

									}


									if ( nodeConst189 ) {

										nodeVar526 = 32.0;

									} else {

										nodeVar526 = 0.0;

									}

									let nodeConst190 = max( ( ( nodeConst186 - nodeVar526 ) / 6.0 ), 1.0 );

									if ( ( nodeConst190 < 1.45 ) ) {

										nodeVar525 = 1.0;

									} else {


										if ( ( nodeConst190 < 2.4 ) ) {

											nodeVar527 = 2.0;

										} else {

											nodeVar527 = 4.0;

										}

										nodeVar525 = nodeVar527;

									}

									let nodeConst205 = ( clamp( nodeVar524, 0.0, 0.999 ) * nodeVar525 );
									let nodeConst207 = ( nodeConst190 / nodeVar525 );
									let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
									let nodeConst209 = ( ( ( ( fract( nodeConst205 ) - 0.5 ) * nodeConst207 ) / nodeConst208 ) + 0.5 );
									nodeVar520 = nodeConst209;

								}


								if ( nodeConst189 ) {


									if ( nodeConst189 ) {

										let nodeConst196 = ( ( ( nodeConst80.w - ( nodeConst186 * 4.0 ) ) - 1.0 ) * 0.5 );
										nodeVar529 = ( 1.0 - nodeConst196 );

									} else {

										let nodeConst188 = ( ( ( nodeConst80.z - ( nodeConst187 * 4.0 ) ) - 1.0 ) * 0.5 );
										nodeVar529 = nodeConst188;

									}


									if ( nodeConst189 ) {

										nodeVar531 = 32.0;

									} else {

										nodeVar531 = 0.0;

									}

									let nodeConst190 = max( ( ( nodeConst186 - nodeVar531 ) / 6.0 ), 1.0 );

									if ( ( nodeConst190 < 1.45 ) ) {

										nodeVar530 = 1.0;

									} else {


										if ( ( nodeConst190 < 2.4 ) ) {

											nodeVar532 = 2.0;

										} else {

											nodeVar532 = 4.0;

										}

										nodeVar530 = nodeVar532;

									}

									let nodeConst205 = ( clamp( nodeVar529, 0.0, 0.999 ) * nodeVar530 );
									let nodeConst207 = ( nodeConst190 / nodeVar530 );
									let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
									let nodeConst209 = ( ( ( ( fract( nodeConst205 ) - 0.5 ) * nodeConst207 ) / nodeConst208 ) + 0.5 );
									nodeVar528 = ( 1.0 - nodeConst209 );

								} else {

									let nodeConst196 = ( ( ( nodeConst80.w - ( nodeConst186 * 4.0 ) ) - 1.0 ) * 0.5 );

									if ( nodeConst189 ) {

										nodeVar533 = 32.0;

									} else {

										nodeVar533 = 0.0;

									}

									let nodeConst190 = max( ( ( nodeConst186 - nodeVar533 ) / 6.0 ), 1.0 );

									if ( ( nodeConst190 < 1.45 ) ) {

										nodeVar534 = 1.0;

									} else {


										if ( ( nodeConst190 < 2.4 ) ) {

											nodeVar535 = 2.0;

										} else {

											nodeVar535 = 4.0;

										}

										nodeVar534 = nodeVar535;

									}

									let nodeConst207 = ( nodeConst190 / nodeVar534 );
									let nodeConst208 = ( min( nodeConst207, 1.0 ) * 0.84 );
									nodeVar528 = ( ( ( nodeConst196 - 0.5 ) / nodeConst208 ) + 0.5 );

								}

								nodeVar518 = ( ( ( ( step( 0.0, nodeVar520 ) * step( nodeVar520, 1.0 ) ) * step( 0.0, nodeVar528 ) ) * step( nodeVar528, 1.0 ) ) * step( 0.5, nodeConst186 ) );

							}

							let nodeConst210 = ( nodeVar113.x * nodeVar518 );
							let nodeConst249 = step( 0.8, nodeConst246 );

							if ( nodeConst6 ) {

								nodeVar536 = v_positionWorld.xz;

							} else {


								if ( ( nodeConst5.x > nodeConst5.z ) ) {

									nodeVar537 = v_positionWorld.z;

								} else {

									nodeVar537 = v_positionWorld.x;

								}

								nodeVar536 = vec2<f32>( nodeVar537, v_positionWorld.y );

							}

							let nodeConst7 = vec2<f32>( ( ( nodeVar536.x * 0.81 ) - ( nodeVar536.y * 0.59 ) ), ( ( nodeVar536.x * 0.59 ) + ( nodeVar536.y * 0.81 ) ) );
							nodeVar3 = textureSample( nodeUniform0, nodeUniform0_sampler, ( nodeConst7 * vec2<f32>( 0.021 ) ) );
							nodeVar4 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 0.13 ) ) + vec2<f32>( 0.31, 0.17 ) ) );
							nodeVar8 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 0.37 ) ) + vec2<f32>( 0.53, 0.29 ) ) );
							let nodeConst9 = smoothstep( 45.0, 6.0, length( ( v_positionWorld - render.cameraPosition ) ) );
							nodeVar9 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 1.9 ) ) + vec2<f32>( 0.17, 0.71 ) ) );
							let nodeConst10 = smoothstep( 18.0, 4.0, length( ( v_positionWorld - render.cameraPosition ) ) );
							let nodeConst11 = smoothstep( 0.4, 0.68, ( ( ( nodeVar3.x * 0.6 ) + ( nodeVar4.x * 0.4 ) ) + ( ( ( ( nodeVar8.y - 0.5 ) * nodeConst9 ) + ( ( nodeVar9.x - 0.5 ) * nodeConst10 ) ) * 0.2 ) ) );
							let nodeConst188 = ( ( ( nodeConst80.z - ( nodeConst187 * 4.0 ) ) - 1.0 ) * 0.5 );
							let nodeConst196 = ( ( ( nodeConst80.w - ( nodeConst186 * 4.0 ) ) - 1.0 ) * 0.5 );
							let nodeConst250 = ( min( max( ( ( max( abs( ( nodeConst188 - 0.5 ) ), abs( ( nodeConst196 - 0.5 ) ) ) - 0.46 ) * 25.0 ), 0.0 ), 1.0 ) * step( 0.5, nodeConst186 ) );
							nodeVar476 = ( ( ( ( mix( vec3<f32>( 1.0, 0.7, 0.36 ), vec3<f32>( 0.16, 0.015, 0.01 ), nodeConst210 ) * vec3<f32>( nodeConst249 ) ) * vec3<f32>( 0.55 ) ) * vec3<f32>( ( 1.0 - ( nodeConst11 * 0.5 ) ) ) ) * vec3<f32>( ( 1.0 - nodeConst250 ) ) );

						}

						nodeVar475 = nodeVar476;

					} else {


						if ( ( nodeConst3 == 29.0 ) ) {

							let nodeConst80 = ( nodeVarying9 * vec4<f32>( 255.0 ) );

							if ( nodeConst6 ) {

								nodeVar539 = 0.12;

							} else {

								nodeVar539 = 2.6;

							}

							nodeVar538 = ( mix( nodeUniform5.value[ i32( floor( ( nodeConst80.y + 0.5 ) ) ) ].xyz, vec3<f32>( 1.0, 0.62, 0.3 ), 0.4 ) * vec3<f32>( nodeVar539 ) );

						} else {


							if ( ( nodeConst3 == 30.0 ) ) {

								let nodeConst80 = ( nodeVarying9 * vec4<f32>( 255.0 ) );
								nodeVar540 = ( nodeUniform5.value[ i32( floor( ( nodeConst80.y + 0.5 ) ) ) ].xyz * vec3<f32>( 0.07 ) );

							} else {

								nodeVar540 = vec3<f32>( 0.0, 0.0, 0.0 );

							}

							nodeVar538 = nodeVar540;

						}

						nodeVar475 = nodeVar538;

					}

					nodeVar437 = nodeVar475;

				}

				nodeVar433 = nodeVar437;

			}

			nodeVar432 = nodeVar433;

		}

		nodeVar405 = nodeVar432;

	}


	if ( ( nodeConst5.x > nodeConst5.z ) ) {

		nodeVar541 = v_positionWorld.z;

	} else {

		nodeVar541 = v_positionWorld.x;

	}

	let nodeConst16 = vec2<f32>( ( nodeVar541 / 2.7 ), ( v_positionWorld.y / 3.1 ) );
	let nodeConst20 = floor( nodeConst16 );
	let nodeConst27 = fn5( u32( ( ( nodeConst20.x + 8000.0 ) + ( nodeConst20.y * 71.0 ) ) ) );
	let nodeConst302 = fract( ( nodeConst27 * 91.0 ) );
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

		nodeVar542 = 0.4;

	} else {


		if ( ( nodeConst29 < 0.4 ) ) {

			nodeVar543 = 0.33;

		} else {


			if ( ( nodeConst29 < 0.8 ) ) {

				nodeVar544 = 0.46;

			} else {

				nodeVar544 = 0.6;

			}

			nodeVar543 = nodeVar544;

		}

		nodeVar542 = nodeVar543;

	}

	nodeVar16 = nodeVar542;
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

		nodeVar545 = 0.925;

	} else {


		if ( ( nodeConst29 < 0.4 ) ) {

			nodeVar546 = 0.43;

		} else {


			if ( ( nodeConst29 < 0.8 ) ) {

				nodeVar547 = 0.59;

			} else {

				nodeVar547 = 0.5;

			}

			nodeVar546 = nodeVar547;

		}

		nodeVar545 = nodeVar546;

	}

	nodeVar20 = nodeVar545;
	let nodeConst37 = ( max( fwidth( nodeConst16.y ), 0.004 ) * 3.1 );
	let nodeConst30 = ( ( fract( ( nodeConst22 * 41.0 ) ) - 0.5 ) * 0.7 );
	let nodeConst31 = ( ( nodeConst30 * nodeConst26 ) + 1.5 );
	nodeVar22 = ( ( nodeConst17.y * 3.1 ) - mix( ( ( ( nodeConst31 + ( ( fract( ( nodeConst27 * 157.0 ) ) - 0.5 ) * 0.3 ) ) - 0.59 ) + nodeVar20 ), min( ( nodeConst31 + 0.125 ), 2.0 ), nodeVar21 ) );
	let nodeConst32 = floor( ( fract( ( nodeConst16.y / 3.0 ) ) * 3.0 ) );
	let nodeConst33 = floor( ( fract( ( nodeConst22 * 29.0 ) ) * 2.0 ) );
	let nodeConst34 = ( nodeConst21 * 9.3 );
	let nodeConst35 = step( ( ( ( smoothstep( 348.0, 358.0, nodeConst34 ) * -0.32 ) + ( smoothstep( 424.0, 434.0, nodeConst34 ) * 0.28 ) ) + 0.76 ), fn5( u32( ( ( floor( ( nodeConst20.x / 5.0 ) ) + 900.0 ) + ( nodeConst21 * 47.0 ) ) ) ) );

	if ( ( nodeConst3 == 4.0 ) ) {

		nodeVar548 = step( abs( normalWorldGeometry.y ), 0.45 );

	} else {

		nodeVar548 = 0.0;

	}

	nodeVar24 = ( ( ( ( ( ( step( nodeConst24, nodeConst19 ) * step( nodeConst19, ( ( nodeConst24 + nodeConst23 ) - 0.5 ) ) ) * step( abs( ( nodeConst32 - nodeConst33 ) ), 0.5 ) ) + ( ( step( ( nodeConst24 + 0.5 ), nodeConst19 ) * step( nodeConst19, ( ( nodeConst24 + floor( ( fract( ( nodeConst22 * 7.0 ) ) * 3.0 ) ) ) + 0.5 ) ) ) * step( abs( ( ( nodeConst32 - nodeConst33 ) - 1.0 ) ), 0.5 ) ) ) * step( 0.08, nodeConst27 ) ) * nodeConst35 ) * nodeVar548 );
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
	let nodeConst303 = max( max( nodeConst36, nodeConst37 ), 0.05 );

	if ( ( nodeConst28 < 1.35 ) ) {

		nodeVar549 = 0.7;

	} else {

		nodeVar549 = -0.7;

	}

	let nodeConst304 = length( vec2<f32>( ( nodeVar12 - nodeVar549 ), ( nodeVar22 - 0.75 ) ) );

	if ( nodeConst6 ) {

		nodeVar550 = v_positionWorld.xz;

	} else {

		nodeVar550 = vec2<f32>( nodeVar541, v_positionWorld.y );

	}

	let nodeConst7 = vec2<f32>( ( ( nodeVar550.x * 0.81 ) - ( nodeVar550.y * 0.59 ) ), ( ( nodeVar550.x * 0.59 ) + ( nodeVar550.y * 0.81 ) ) );
	nodeVar3 = textureSample( nodeUniform0, nodeUniform0_sampler, ( nodeConst7 * vec2<f32>( 0.021 ) ) );
	nodeVar4 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 0.13 ) ) + vec2<f32>( 0.31, 0.17 ) ) );
	nodeVar6 = textureSample( nodeUniform0, nodeUniform0_sampler, vec2<f32>( ( ( nodeVar541 * 0.053 ) + ( nodeVar4.y * 0.012 ) ), ( v_positionWorld.y * 0.011 ) ) );

	if ( nodeConst6 ) {

		nodeVar551 = 0.0;

	} else {

		nodeVar551 = 1.0;

	}

	let nodeConst8 = ( ( smoothstep( 0.5, 0.85, nodeVar6.z ) * smoothstep( 0.42, 0.62, mix( nodeVar3.y, nodeVar4.x, 0.45 ) ) ) * nodeVar551 );
	nodeVar8 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 0.37 ) ) + vec2<f32>( 0.53, 0.29 ) ) );
	let nodeConst9 = smoothstep( 45.0, 6.0, length( ( v_positionWorld - render.cameraPosition ) ) );
	nodeVar9 = textureSample( nodeUniform0, nodeUniform0_sampler, ( ( nodeConst7 * vec2<f32>( 1.9 ) ) + vec2<f32>( 0.17, 0.71 ) ) );
	let nodeConst10 = smoothstep( 18.0, 4.0, length( ( v_positionWorld - render.cameraPosition ) ) );
	let nodeConst11 = smoothstep( 0.4, 0.68, ( ( ( nodeVar3.x * 0.6 ) + ( nodeVar4.x * 0.4 ) ) + ( ( ( ( nodeVar8.y - 0.5 ) * nodeConst9 ) + ( ( nodeVar9.x - 0.5 ) * nodeConst10 ) ) * 0.2 ) ) );
	let nodeConst12 = fract( ( ( ( nodeVar3.x * 1.9 ) + ( v_positionWorld.y * 0.083 ) ) + ( nodeVar4.y * 0.25 ) ) );
	nodeVar10 = textureSample( nodeUniform0, nodeUniform0_sampler, vec2<f32>( ( ( nodeVar541 * 0.019 ) + ( nodeVar3.y * 0.06 ) ), ( v_positionWorld.y * 0.0045 ) ) );
	let nodeConst13 = mix( vec3<f32>( 0.062, 0.066, 0.03 ), vec3<f32>( 0.125, 0.115, 0.055 ), nodeVar4.x );
	let nodeConst14 = mix( ( ( ( ( ( ( mix( vec3<f32>( 0.115, 0.11, 0.1 ), vec3<f32>( 0.235, 0.215, 0.18 ), ( abs( ( fract( ( ( ( nodeVar3.x * 3.0 ) + ( v_positionWorld.y * 0.55 ) ) + ( nodeVar4.x * 0.9 ) ) ) - 0.5 ) ) * 2.0 ) ) * vec3<f32>( ( ( nodeVar4.w * 0.5 ) + 0.7 ) ) ) * vec3<f32>( ( 1.0 - ( nodeConst8 * 0.25 ) ) ) ) * vec3<f32>( ( 1.0 - ( nodeConst11 * 0.35 ) ) ) ) * vec3<f32>( ( 1.0 - ( ( smoothstep( 0.8, 0.94, nodeConst12 ) * ( 1.0 - smoothstep( 0.94, 1.0, nodeConst12 ) ) ) * 0.55 ) ) ) ) * vec3<f32>( ( 1.0 - ( smoothstep( 0.46, 0.66, nodeVar10.z ) * 0.5 ) ) ) ) * vec3<f32>( ( ( nodeVar3.y * 0.6 ) + 0.72 ) ) ), nodeConst13, ( ( ( smoothstep( 0.0, 0.12, nodeConst12 ) * ( 1.0 - smoothstep( 0.12, 0.26, nodeConst12 ) ) ) * smoothstep( 0.42, 0.56, nodeVar4.x ) ) * 0.8 ) );
	EmissiveColor = ( ( ( nodeVar405 * vec3<f32>( 0.55 ) ) + ( ( ( ( ( ( ( mix( mix( vec3<f32>( 1.0, 0.6, 0.31 ), vec3<f32>( 1.0, 0.83, 0.62 ), step( 0.5, fract( ( nodeConst27 * 37.0 ) ) ) ), mix( vec3<f32>( 0.62, 0.86, 1.0 ), vec3<f32>( 1.0, 0.24, 0.12 ), step( 0.6, fract( ( nodeConst27 * 83.0 ) ) ) ), step( 0.88, fract( ( nodeConst27 * 113.0 ) ) ) ) * mix( vec3<f32>( 1.0, 0.84, 0.65 ), ( mix( vec3<f32>( 0.55, 0.36, 0.18 ), mix( vec3<f32>( 0.45, 0.14, 0.09 ), vec3<f32>( 0.25, 0.36, 0.32 ), step( 0.5, fract( ( nodeConst27 * 17.0 ) ) ) ), step( 0.4, fract( ( nodeConst27 * 31.0 ) ) ) ) * vec3<f32>( 0.72 ) ), ( ( step( 0.55, nodeConst302 ) * step( ( ( ( nodeConst54 * mix( sign( normalWorldGeometry.z ), ( - sign( normalWorldGeometry.x ) ), nodeConst52 ) ) * 0.5 ) + 0.5 ), ( floor( ( ( nodeConst302 * 7.0 ) + 0.5 ) ) * 0.1142857142857143 ) ) ) * ( 1.0 - nodeVar21 ) ) ) ) * vec3<f32>( ( ( fract( ( nodeConst27 * 29.0 ) ) * 0.65 ) + 0.35 ) ) ) * vec3<f32>( nodeConst38 ) ) * vec3<f32>( mix( mix( ( 1.0 - nodeConst55 ), nodeConst57, nodeVar21 ), ( ( ( nodeConst60 * 0.2 ) + 0.03 ) * mix( 1.0, 0.3, nodeVar21 ) ), nodeConst61 ) ) ) * vec3<f32>( step( 0.39, nodeConst27 ) ) ) * vec3<f32>( 0.72 ) ) * vec3<f32>( 0.55 ) ) ) + ( ( ( ( vec3<f32>( 1.0, 0.62, 0.3 ) * vec3<f32>( ( ( smoothstep( ( nodeConst303 * 1.5 ), ( nodeConst303 * 0.6 ), nodeConst304 ) * clamp( ( 0.16 / nodeConst303 ), 0.0, 1.0 ) ) * 2.4 ) ) ) + ( ( ( nodeConst14 * vec3<f32>( 1.0, 0.6, 0.3 ) ) * vec3<f32>( ( ( ( pow( smoothstep( 1.1, 0.0, nodeConst304 ), 2.0 ) * smoothstep( 0.0, 0.12, nodeConst17.x ) ) * smoothstep( 1.0, 0.88, nodeConst17.x ) ) * smoothstep( 1.0, 0.88, nodeConst17.y ) ) ) ) * vec3<f32>( 1.6 ) ) ) * vec3<f32>( ( ( nodeVar21 * step( fract( ( nodeConst27 * 23.0 ) ), 0.4999 ) ) * nodeVar24 ) ) ) * vec3<f32>( 0.55 ) ) );
	let nodeConst305 = max( vec4<f32>( ( vec3<f32>( 0.0, 0.0, 0.0 ) + EmissiveColor ), DiffuseColor.w ), vec4<f32>( 0.0 ) );
	Output = nodeConst305;

	// result

	output.color = nodeConst305;

	return output;

}

extends Node3D

const CLIPS := ["Idle", "Walk", "Talk", "Gesture", "Guard", "Listen", "Blink", "Concern"]
const ATLAS := "res://assets/atlas/"
var actor: Node3D
var rig: Skeleton3D
var player: AnimationPlayer
var camera: Camera3D
var lantern: OmniLight3D
var key: DirectionalLight3D
var code_errors: Array[String] = []

func _fail(m: String)->void:
	code_errors.append(m)
	push_error(m)

func _ready()->void:
	_build_scene()
	await get_tree().process_frame
	if actor == null or rig == null or player == null:
		get_tree().quit(3)
		return
	var actual := Array(player.get_animation_list())
	var active: Array[String] = []
	var clip_lengths := {}
	for name in actual:
		var clip: Animation = player.get_animation(name)
		if name == "RESET":
			continue
		if clip.length > .08 and clip.get_track_count() > 0:
			active.append(name)
			clip_lengths[name] = {"seconds": snapped(clip.length,0.001), "tracks": clip.get_track_count()}
	var mesh_count := actor.find_children("*","MeshInstance3D",true,false).size()
	var visible_skin := 0
	for node in actor.find_children("*","MeshInstance3D",true,false):
		if (node as MeshInstance3D).skin != null:
			visible_skin += 1
	if active.size() != 8:
		_fail("Expected eight nonempty animation clips")
	if visible_skin == 0:
		_fail("No imported skinned mesh")
	var required := CLIPS
	for nam in required:
		if not active.has(nam): _fail("Missing required "+nam)
	var head_idx := rig.find_bone("Head")
	if head_idx < 0: _fail("Missing Head bone")
	var rig_motion := 0.0
	var bones_animated := 0
	var time_counts := {}
	for cname in active:
		player.play(cname)
		player.advance(0)
		rig.force_update_all_bone_transforms()
		var base: Array[Transform3D] = []
		for i in rig.get_bone_count():
			base.append(rig.get_bone_global_pose(i))
		var clip: Animation = player.get_animation(cname)
		var pose_changes := 0
		for t in [0.19,0.37,0.61]:
			player.seek(t * clip.length,true)
			player.advance(0)
			rig.force_update_all_bone_transforms()
			for i in rig.get_bone_count():
				var x := rig.get_bone_global_pose(i)
				var dist := x.origin.distance_to(base[i].origin)
				var angle := x.basis.get_rotation_quaternion().angle_to(base[i].basis.get_rotation_quaternion())
				rig_motion = maxf(rig_motion,maxf(dist,angle))
				if dist > .0002 or angle > .009:
					pose_changes += 1
		bones_animated += pose_changes
		time_counts[cname] = pose_changes
		if pose_changes == 0:
			_fail("No animated bone frame deltas for "+cname)
	print(JSON.stringify({"godot":Engine.get_version_info().string,"display":DisplayServer.get_name(),"adapter":RenderingServer.get_video_adapter_name(),"materials":3,"rig_bones":rig.get_bone_count(),"mesh_count":mesh_count,"skinned_meshes":visible_skin,"animations":clip_lengths,"pose_deltas":time_counts,"max_motion":snapped(rig_motion,0.001),"pose_delta_count":bones_animated,"lights":2,"key_enabled_shadows":key.shadow_enabled,"lantern_enabled_shadows":lantern.shadow_enabled,"errors":code_errors}))
	if code_errors.size() > 0:
		get_tree().quit(4)
		return
	if DisplayServer.get_name() == "headless":
		get_tree().quit(0)
		return
	var args := OS.get_cmdline_user_args()
	if args.has("--capture"):
		await _capture()
		get_tree().quit(0)

func _build_scene()->void:
	var e := Environment.new()
	e.background_mode=Environment.BG_COLOR
	e.background_color=Color("5a717e")
	e.ambient_light_source=Environment.AMBIENT_SOURCE_COLOR
	e.ambient_light_color=Color("c2d9e8")
	e.ambient_light_energy=.39
	e.fog_enabled=true
	e.fog_light_color=Color("7f9095")
	e.fog_density=.014
	e.tonemap_mode=Environment.TONE_MAPPER_ACES
	var env := WorldEnvironment.new()
	env.environment=e
	add_child(env)
	var floor_material:=StandardMaterial3D.new()
	floor_material.albedo_texture=load(ATLAS+"quay-diffuse.webp") as Texture2D
	floor_material.normal_enabled=true
	floor_material.normal_texture=load(ATLAS+"quay-normal.webp") as Texture2D
	floor_material.normal_scale=1.25
	floor_material.roughness=.75
	floor_material.roughness_texture=load(ATLAS+"quay-rough.webp") as Texture2D
	floor_material.roughness_texture_channel=BaseMaterial3D.TEXTURE_CHANNEL_RED
	floor_material.uv1_scale=Vector3(9.33,6.66,1)
	floor_material.metallic=.04
	for tex in [floor_material.albedo_texture,floor_material.normal_texture,floor_material.roughness_texture]:
		if tex==null: _fail("Atlas texture unavailable")
	var floor_mesh:=PlaneMesh.new()
	floor_mesh.size=Vector2(14,10)
	var g:=MeshInstance3D.new()
	g.mesh=floor_mesh
	g.material_override=floor_material
	add_child(g)
	var plaster := _mat(Color("525b55"),.84)
	var copper := _mat(Color("8c6a40"),.45,.58)
	var post := _mat(Color("191d1c"),.42,.41)
	var wood := _mat(Color("4a3324"),.85)
	var dark := _mat(Color("232829"),.86)
	var emit := _mat(Color("ffc780"),.22)
	emit.emission_enabled=true
	emit.emission=Color("ff993a")
	emit.emission_energy_multiplier=.76
	_box(Vector3(0,1.26,-2.04),Vector3(10,2.52,.46),plaster)
	for x in [-3.8,-1.84,1.95,3.81]:
		_box(Vector3(x,1.28,-1.77),Vector3(.17,2.56,.16),wood)
		_box(Vector3(x+.59,1.54,-1.77),Vector3(.67,1.02,.14),wood)
		_box(Vector3(x+.59,1.55,-1.69),Vector3(.53,.84,.08),dark)
	_box(Vector3(0,2.53,-1.76),Vector3(10,.20,.18),wood)
	_box(Vector3(0,.16,-1.75),Vector3(10,.32,.24),dark)
	_box(Vector3(1.47,1.01,-.63),Vector3(.10,2.02,.10),post)
	_box(Vector3(1.47,1.94,-.63),Vector3(.31,.11,.31),copper)
	_box(Vector3(1.47,2.13,-.63),Vector3(.24,.32,.24),emit)
	_box(Vector3(1.47,2.33,-.63),Vector3(.34,.09,.34),copper)
	for x in [-.134,.134]:
		for z in [-.134,.134]:
			_box(Vector3(1.47+x,2.13,-.63+z),Vector3(.023,.34,.023),post)
	for p in [Vector3(1.26,.23,-1.24),Vector3(-1.03,.25,-.84),Vector3(-1.49,.15,-.92)]:
		_box(p,Vector3(.55,p.y*2,.43),wood).rotation_degrees.y=p.x*14
		_box(p+Vector3(.0,.025,.223),Vector3(.54,.04,.05),copper).rotation_degrees.y=p.x*14
	var packed := load("res://assets/mira.glb") as PackedScene
	if packed==null:
		_fail("GLB did not import")
		return
	actor=packed.instantiate() as Node3D
	add_child(actor)
	var arigs := actor.find_children("*","Skeleton3D",true,false)
	var players := actor.find_children("*","AnimationPlayer",true,false)
	if arigs.size()>0: rig=arigs[0] as Skeleton3D
	if players.size()>0: player=players[0] as AnimationPlayer
	actor.rotation_degrees.y=4
	for m in actor.find_children("*","MeshInstance3D",true,false):
		(m as MeshInstance3D).cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	key=DirectionalLight3D.new()
	key.light_color=Color("c2d9f3")
	key.light_energy=.76
	key.shadow_enabled=true
	key.directional_shadow_max_distance=12.0
	key.rotation_degrees=Vector3(-39,-36,0)
	add_child(key)
	lantern=OmniLight3D.new()
	lantern.position=Vector3(1.30,1.95,-.48)
	lantern.light_color=Color("ffad56")
	lantern.light_energy=1.05
	lantern.omni_range=6.7
	lantern.omni_attenuation=1.65
	lantern.shadow_enabled=true
	add_child(lantern)
	camera=Camera3D.new()
	camera.position=Vector3(1.3,1.57,3.7)
	camera.fov=42.0
	camera.near=.035
	add_child(camera)
	camera.look_at(Vector3(.37,.94,0))
	camera.current=true

func _mat(col: Color,r: float=0.6, metallic: float=0.0)->StandardMaterial3D:
	var material:=StandardMaterial3D.new()
	material.albedo_color=col
	material.roughness=r
	material.metallic=metallic
	return material

func _box(p: Vector3,size: Vector3,m: Material)->MeshInstance3D:
	var b:=BoxMesh.new()
	b.size=size
	var o:=MeshInstance3D.new()
	o.mesh=b
	o.material_override=m
	add_child(o)
	o.position=p
	return o

func _shot(name: String)->void:
	for i in 4:
		await get_tree().process_frame
	await RenderingServer.frame_post_draw
	var image:=get_viewport().get_texture().get_image()
	if image == null or image.is_empty():
		_fail("Viewport PNG unavailable")
		return
	var path:=ProjectSettings.globalize_path("res://"+name+".png")
	var status:=image.save_png(path)
	if status==OK: print("Captured ",name," ",image.get_size())
	else: _fail("Failed screenshot "+str(status))

func _capture()->void:
	player.play("Idle")
	player.seek(.3,true)
	player.advance(0)
	player.pause()
	await _shot("godot-bench-light-shadow")
	key.shadow_enabled=false
	lantern.shadow_enabled=false
	await _shot("godot-bench-no-shadow")
	key.shadow_enabled=true
	lantern.shadow_enabled=true
	camera.position=Vector3(.17,1.58,1.12)
	camera.fov=33.0
	camera.look_at(Vector3(0,1.62,0))
	player.play("Talk")
	player.seek(.4,true)
	player.advance(0)
	player.pause()
	await _shot("godot-bench-mira-close")

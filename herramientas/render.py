"""Render local de la malla de Órbita. Se ejecuta en Blender con preferencias temporales."""
import json
import time
import struct
import sys
from pathlib import Path
from math import radians, sin, cos
import bpy
from mathutils import Vector

carpeta = Path(sys.argv[sys.argv.index("--")+1])
cfg = json.loads((carpeta / "ajustes.json").read_text(encoding="utf8"))
escena = bpy.context.scene

def configurar_gpu():
    escena.render.engine = "CYCLES"
    pref = bpy.context.preferences.addons["cycles"].preferences
    pref.refresh_devices()
    for motor in ("OPTIX", "CUDA"):
        gpu = next((d for d in pref.devices if d.type == motor), None)
        if gpu is None:
            continue
        pref.compute_device_type = motor
        for d in pref.devices:
            d.use = d.id == gpu.id and d.type == motor
        escena.cycles.device = "GPU"
        escena.cycles.samples = cfg["muestras"]
        escena.cycles.max_bounces = 3
        escena.cycles.use_adaptive_sampling = True
        escena.cycles.adaptive_threshold = .012
        escena.cycles.use_denoising = True
        escena.cycles.denoiser = "OPTIX" if motor == "OPTIX" else "OPENIMAGEDENOISE"
        escena.cycles.denoising_use_gpu = True
        detalle = f"{gpu.name} · {motor}"
        print("GPU_ORBITA " + detalle, flush=True)
        return detalle
    raise RuntimeError("Cycles no detectó una GPU OptiX o CUDA. Puedes usar Guardar PNG en el visor.")

def retrato():
    n = 193
    z = struct.unpack(f"<{n*n}f", (carpeta / "altura.bin").read_bytes())
    escala = cfg["prof"] / 100
    puntos = [(2*(i%n)/(n-1)-1, 1-2*(i//n)/(n-1), (h-.22)*escala) for i,h in enumerate(z)]
    textura = bpy.data.images.load(str(carpeta / "textura.png"))
    textura.pack()
    # Omite las celdas transparentes conservando un margen para las puntas del pelo.
    mini = textura.copy()
    mini.scale(n,n)
    alfa = mini.pixels[:][3::4]
    bpy.data.images.remove(mini)
    caras = []
    for y in range(n-1):
        for x in range(n-1):
            a = y*n+x
            b = (n-2-y)*n+x
            if max(alfa[b],alfa[b+1],alfa[b+n],alfa[b+n+1]) > .005:
                caras.extend([(a,a+n,a+n+1),(a,a+n+1,a+1)])
    if not caras:
        raise RuntimeError("La textura no tiene píxeles visibles.")
    m = bpy.data.meshes.new("Relieve editable")
    m.from_pydata(puntos, [], caras)
    m.update()
    uv = m.uv_layers.new(name="Retrato")
    for l in m.loops:
        x,y,_ = puntos[l.vertex_index]
        uv.data[l.index].uv = ((x+1)/2,(y+1)/2)
    m.polygons.foreach_set("use_smooth", [True]*len(caras))
    obj = bpy.data.objects.new("Retrato · Órbita", m)
    escena.collection.objects.link(obj)
    obj.rotation_mode = "YXZ"
    obj.rotation_euler = (radians(cfg["inclinacion"]), radians(cfg["giro"]), 0)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    mat = bpy.data.materials.new("Ilustración satinada")
    mat.use_nodes = True
    nt = mat.node_tree
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.location = (-600,280)
    tex.image = textura
    tex.extension = 'CLIP'
    bsdf = next(node for node in nt.nodes if node.type == 'BSDF_PRINCIPLED')
    for entrada in ("Base Color","Emission Color"):
        nt.links.new(tex.outputs["Color"],bsdf.inputs[entrada])
    nt.links.new(tex.outputs["Alpha"],bsdf.inputs["Alpha"])
    bsdf.inputs["Emission Strength"].default_value = .19
    bsdf.inputs["Roughness"].default_value = .35 + cfg["suavidad"]*.004
    bsdf.inputs["Specular IOR Level"].default_value = .13
    m.materials.append(mat)
    return len(caras)

def luz(nombre,pos,color,potencia,tam):
    datos = bpy.data.lights.new(nombre, "AREA")
    datos.energy = potencia
    datos.color = color
    datos.shape = "DISK"
    datos.size = tam
    obj = bpy.data.objects.new(nombre, datos)
    escena.collection.objects.link(obj)
    obj.location = pos
    obj.rotation_euler = (-Vector(pos)).to_track_quat("-Z","Y").to_euler()

def estudio():
    cam = bpy.data.cameras.new("Cámara ortográfica")
    cam.type = "ORTHO"
    cam.ortho_scale = 2 / (.982 * cfg["zoom"] / 100)
    escena.camera = bpy.data.objects.new("Cámara",cam)
    escena.collection.objects.link(escena.camera)
    escena.camera.location = (0, .009 * cam.ortho_scale, 5)
    tonos = {
        "estudio": ((1,.91,.84),(.69,.78,1),(.78,.61,1)),
        "luna": ((.66,.76,1),(.81,.56,1),(.25,.78,1)),
        "atardecer": ((1,.66,.45),(.72,.59,1),(1,.31,.53))
    }
    clave,relleno,perfil = tonos[cfg["estilo"]]
    a = radians(cfg["luz"])
    signo = -1 if a>0 else 1
    luz("Principal",(2.4*sin(a),1.3,1.1+1.6*cos(a)),clave,1.08*cfg["potencia"],.4+.024*cfg["suavidad"])
    luz("Relleno",(1.6*signo,-.8,2.3),relleno,36,2.7)
    luz("Contorno",(2.3*signo,1.4,.22),perfil,1.3*cfg["borde"],1.3)
    escena.world.color=(.035,.035,.045)
    escena.view_settings.view_transform="Standard"
    r = escena.render
    r.resolution_x = r.resolution_y = cfg["lado"]
    r.resolution_percentage = 100
    r.film_transparent = True
    r.image_settings.file_format = "PNG"
    r.image_settings.color_mode = "RGBA"
    r.image_settings.color_depth = "8"
    r.filepath = str(carpeta / "render.png")
    for area in bpy.context.screen.areas if bpy.context.screen else []:
        if area.type == "VIEW_3D":
            area.spaces.active.region_3d.view_perspective = "CAMERA"
            area.spaces.active.shading.type = 'SOLID'
            area.spaces.active.shading.color_type = 'TEXTURE'

try:
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete()
    gpu = configurar_gpu()
    caras = retrato()
    estudio()
    inicio = time.perf_counter()
    bpy.ops.render.render(write_still=True)
    segundos = round(time.perf_counter() - inicio,2)
    escena.render.filepath = "//render.png"
    bpy.ops.wm.save_as_mainfile(filepath=str(carpeta / "escena.blend"), compress=True)
    (carpeta / "motor.json").write_text(json.dumps(dict(gpu=gpu,triangulos=caras,segundos=segundos), ensure_ascii=False),encoding="utf8")
except Exception as error:
    print("ERROR_ORBITA " + str(error), flush=True)
    raise

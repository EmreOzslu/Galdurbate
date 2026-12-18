"""Run from Unreal Editor, in a local project, with Python Editor Script Plugin enabled.
Imports only assets; does not mutate any level or project settings."""
import os
import unreal

root = os.path.join(os.path.dirname(__file__), "..", "art-source")
for stems, folder, minimum in (("mira", "Mira", 1), ("player", "Izci", 1)):
    src = os.path.abspath(os.path.join(root, stems + ".fbx"))
    if not os.path.isfile(src):
        raise FileNotFoundError("Unzip the Fener Altında source archives into art-source: " + src)
    ui = unreal.FbxImportUI()
    ui.set_editor_property("automated_import_should_detect_type", False)
    ui.set_editor_property("import_as_skeletal", True)
    ui.set_editor_property("mesh_type_to_import", unreal.FBXImportType.FBXIT_SKELETAL_MESH)
    ui.set_editor_property("import_mesh", True)
    ui.set_editor_property("import_animations", True)
    ui.set_editor_property("import_materials", True)
    ui.set_editor_property("import_textures", False)
    task = unreal.AssetImportTask()
    task.set_editor_property("filename", src)
    task.set_editor_property("destination_path", "/Game/Galdurbate/FenerAltinda/" + folder)
    task.set_editor_property("automated", True)
    task.set_editor_property("replace_existing", False)
    task.set_editor_property("save", True)
    task.set_editor_property("options", ui)
    unreal.AssetToolsHelpers.get_asset_tools().import_asset_tasks([task])
    paths = task.get_editor_property("imported_object_paths")
    if len(paths) < minimum:
        unreal.log_warning("Nothing newly written for " + folder + "; check import log or existing assets.")
    for path in paths:
        asset = unreal.load_asset(path)
        unreal.log(folder + " | " + str(path) + " | " + (asset.get_class().get_name() if asset else "missing"))

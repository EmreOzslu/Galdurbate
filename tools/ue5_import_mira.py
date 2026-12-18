"""Unreal Editor Python: import a local Mira FBX; enable Python first."""
import os
import unreal

SOURCE = os.path.join(os.path.dirname(__file__), "..", "art-source", "mira.fbx")
if not os.path.isfile(SOURCE):
    raise RuntimeError("Unzip Mira-Blender-UE5.zip into art-source/ first.")
ui = unreal.FbxImportUI()
ui.set_editor_property("automated_import_should_detect_type", False)
ui.set_editor_property("import_as_skeletal", True)
ui.set_editor_property("mesh_type_to_import", unreal.FBXImportType.FBXIT_SKELETAL_MESH)
ui.set_editor_property("import_mesh", True)
ui.set_editor_property("import_animations", True)
ui.set_editor_property("import_materials", True)
ui.set_editor_property("import_textures", False)
task = unreal.AssetImportTask()
task.set_editor_property("filename", os.path.abspath(SOURCE))
task.set_editor_property("destination_path", "/Game/Galdurbate/Mira")
task.set_editor_property("automated", True)
task.set_editor_property("replace_existing", False)
task.set_editor_property("save", True)
task.set_editor_property("options", ui)
unreal.AssetToolsHelpers.get_asset_tools().import_asset_tasks([task])
paths = task.get_editor_property("imported_object_paths")
if not paths:
    raise RuntimeError("No assets were imported; inspect the Unreal import log.")
for path in paths:
    unreal.log(str(path))

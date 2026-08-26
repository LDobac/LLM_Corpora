"""R2 contract: selected A materials with one continuous seat and back cushion."""

from __future__ import annotations

from c1_sofa_spec import *  # noqa: F401,F403


REVISION = "c1-r02"
STATUS = "A-material-selected-geometry-revision-visual-review-pending"

MATERIAL_CANDIDATES = {
    "A": {
        "label": "selected steel-blue shell / pale fabric proxy",
        "recommendation": "selected-material-direction",
        "shell": "molded_plastic_steel_blue",
        "cushion": "concrete_resin",
        "frame": "anodized_aluminum",
        "underbody": "powder_coated_steel",
    }
}

COMPONENTS = [
    {"name": "Underbody", "role": "underbody", "center": [1.00, 1.00, 0.09], "size": [1.80, 1.30, 0.18], "material_role": "underbody", "bevel": "B2"},
    {"name": "Shell_Base", "role": "shell-base", "center": [1.00, 0.99, 0.34], "size": [1.76, 1.54, 0.38], "material_role": "shell", "bevel": "B3"},
    {"name": "Arm_Left", "role": "arm-left", "center": [0.21, 0.94, 0.76], "size": [0.22, 1.34, 0.78], "material_role": "shell", "bevel": "B3"},
    {"name": "Arm_Right", "role": "arm-right", "center": [1.79, 0.94, 0.76], "size": [0.22, 1.34, 0.78], "material_role": "shell", "bevel": "B3"},
    {"name": "Back_Shell", "role": "back-shell", "center": [1.00, 1.69, 1.01], "size": [1.76, 0.22, 1.10], "material_role": "shell", "bevel": "B3"},
    {"name": "Seat_Cushion", "role": "continuous-seat-cushion", "center": [1.00, 0.81, 0.62], "size": [1.46, 0.94, 0.22], "material_role": "cushion", "bevel": "B3"},
    {"name": "Back_Cushion", "role": "continuous-back-cushion", "center": [1.00, 1.50, 1.05], "size": [1.46, 0.24, 0.70], "material_role": "cushion", "bevel": "B3"},
    {"name": "Plinth_Front", "role": "metal-plinth-front", "center": [1.00, 0.23, 0.06], "size": [1.52, 0.10, 0.12], "material_role": "frame", "bevel": "B2"},
    {"name": "Plinth_Back", "role": "metal-plinth-back", "center": [1.00, 1.77, 0.06], "size": [1.52, 0.10, 0.12], "material_role": "frame", "bevel": "B2"},
]

OUTPUTS = {
    "blend": HERE / "sofa_c1-r02_candidates.blend",
    "metadata": HERE / "sofa_c1-r02.metadata.json",
    "manifest": HERE / "sofa_c1-r02.scene-manifest.json",
    "validation": VALIDATION_DIR / "sofa_c1-r02.validation.json",
    "provenance": VALIDATION_DIR / "sofa_c1-r02.provenance.sha256.json",
    "greybox_sheet": REVIEW_DIR / "sofa_c1-r02_continuous-cushion-greybox.png",
    "visual_gate": REVIEW_DIR / "sofa_c1-r02_A-continuous-seat-back_visual-gate.png",
    "technical_sheet": REVIEW_DIR / "sofa_c1-r02_A-continuous_origin-depth-footprint-shadow.png",
}

CHANGE_DECISION = {
    "selected_from_r01": "A material direction",
    "requested_change": "merge two seat cushions into one continuous cushion and two back cushions into one continuous cushion",
    "unchanged": ["shell", "arms", "underbody", "plinth", "footprint", "camera", "rig", "pivot", "materials"],
    "full_visual_approval": "pending-r02-geometry-review",
}

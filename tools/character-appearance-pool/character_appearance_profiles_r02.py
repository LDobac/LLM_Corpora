from __future__ import annotations

import sys
from copy import deepcopy
from pathlib import Path
from typing import Any


HERE = Path(__file__).resolve().parent
if str(HERE) not in sys.path:
    sys.path.insert(0, str(HERE))

from character_appearance_profiles_r01 import PROFILES as R01_PROFILES  # noqa: E402


IDENTITY_AUTHORITY = {
    "stableAssetId": "character/appearance-thumbnails",
    "packageRevision": "character-thumbnails-r01",
    "sourceFormAuthority": "approved Character C",
    "sourceImageSha256": "701281A254D7C3910D41500F267D713556C676574A4C381793EDC20B06BB85EA",
    "source": "approved-2d-character-c-thumbnails-and-identity-anchor",
}

WORK_BODY_AUTHORITY = {
    "stableAssetId": "character/bridge-bay-assigned-work-actor",
    "revision": "r02",
    "candidateId": "B-bridge-bay-selected",
    "sourceBlendSha256": "7E36FEB8DEC3E8996C1AF840DB2D793B61851E269816BAFEBB24CEC6D260C526",
    "rigName": "BridgeBay_Selected_Rig",
    "totalBones": 16,
    "deformBones": 15,
    "headCount": 2.58,
    "proportionPolicy": "stylized-adult-2.5-to-3-heads",
}

WORKSTATION_AUTHORITY = {
    "stableAssetId": "furniture/research-seat",
    "packageRevision": "bridge-bay-r02p01",
    "candidateKey": "furniture/research-seat.bridge-bay-r02p01",
    "sourceBlendSha256": WORK_BODY_AUTHORITY["sourceBlendSha256"],
}

FOUNDER_WORKSTATION_AUTHORITY = {
    "stableAssetId": "equipment/personal-pc-desk",
    "packageRevision": "personal-pc-desk-r03",
    "sourceBlendSha256": "B9F5D672C2F51D0F272713FD533E6CA6D2AC0F872C643A4DB55C7B26BAEA1337",
    "stationSocketSource": (
        "personal-pc-desk-r03.manifest.json#"
        "workstationAttachmentProfile.payload.fixedStationSocketsWorldBU"
    ),
}

CLIP_CONTRACT = {
    "state": "work",
    "semanticName": "sit-work",
    "frameCount": 8,
    "fps": 8,
    "repeat": -1,
    "actorOnly": True,
    "furnitureMutationAllowed": False,
}


SILHOUETTE_FEATURES: dict[str, list[str]] = {
    "founder-kang-dohyeon": ["shaggy-layered-hair", "full-beard", "round-glasses", "plaid-overshirt"],
    "researcher-seo-yuna": ["chin-length-bob", "round-glasses", "teal-cardigan", "white-collar"],
    "researcher-han-jimin": ["low-ponytail", "cropped-jacket", "rust-turtleneck", "belt"],
    "researcher-oh-minseo": ["short-wavy-bob", "lilac-overshirt", "cream-inner", "wide-trousers"],
    "researcher-kim-taeo": ["clean-side-part", "square-glasses", "rolled-oxford-sleeves", "belt"],
    "researcher-park-junho": ["dense-curly-cap", "mustard-sweater-vest", "white-collar", "brown-trousers"],
    "researcher-lee-doyun": ["close-buzz-cut", "olive-field-overshirt", "dark-tee", "dark-trousers"],
    "researcher-choi-hyunwoo": ["medium-wavy-fringe", "blue-hood", "charcoal-blazer", "drawstrings"],
    "researcher-kang-minjae": ["center-part-curtains", "rectangular-glasses", "charcoal-turtleneck", "khaki-trousers"],
    "researcher-lim-sion": ["textured-spiky-hair", "moss-work-shirt", "cream-inner", "navy-trousers"],
    "researcher-bae-jihun": ["swept-undercut", "burgundy-cardigan", "blue-collar", "dark-trousers"],
}


# The shared Bridge Bay key/fill rig lifts near-black Principled materials at
# actual 1x.  These display colors preserve the small warm/cool differences in
# the approved thumbnails while keeping every hairstyle decisively dark.
HAIR_DISPLAY_COLORS: dict[str, str] = {
    "founder-kang-dohyeon": "#020100",
    "researcher-seo-yuna": "#090607",
    "researcher-han-jimin": "#0A0605",
    "researcher-oh-minseo": "#0C0707",
    "researcher-kim-taeo": "#090707",
    "researcher-park-junho": "#0B0705",
    "researcher-lee-doyun": "#090605",
    "researcher-choi-hyunwoo": "#0A0606",
    "researcher-kang-minjae": "#080606",
    "researcher-lim-sion": "#0A0705",
    "researcher-bae-jihun": "#080505",
}


HAIR_GEOMETRY_POLICIES: dict[str, dict[str, Any]] = {
    "shaggy": {
        "family": "low-tapered-layered-tufts",
        "roundSilhouettePiecesAllowed": False,
    },
    "textured": {
        "family": "low-tapered-spiky-tufts",
        "roundSilhouettePiecesAllowed": False,
    },
    "curly": {
        "family": "round-curled-clusters",
        "roundSilhouettePiecesAllowed": True,
    },
}


def _enrich(row: dict[str, Any]) -> dict[str, Any]:
    result = deepcopy(row)
    features = SILHOUETTE_FEATURES[result["id"]]
    result["silhouetteFeatures"] = features
    result["hairLookdev"] = {
        "sourceColor": result["colors"]["hair"],
        "displayColor": HAIR_DISPLAY_COLORS[result["id"]],
        "roughness": 0.94,
        "iorLevel": 0.0,
        "coatWeight": 0.0,
        "sheenWeight": 0.0,
        "policy": "thumbnail-colored-dark-warm-low-specular",
    }
    result["hairGeometryPolicy"] = deepcopy(HAIR_GEOMETRY_POLICIES.get(
        result["hairStyle"],
        {
            "family": "profile-shaped-cap-and-locks",
            "roundSilhouettePiecesAllowed": True,
        },
    ))
    result["identitySignature"] = "|".join([
        result["hairStyle"],
        result["facialHair"],
        result["eyewear"],
        result["topStyle"],
        result["topPattern"],
        *features,
    ])
    return result


PROFILES = [_enrich(row) for row in R01_PROFILES]

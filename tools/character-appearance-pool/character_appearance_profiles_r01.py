from __future__ import annotations

from typing import Any


BASE_STRUCTURE = {
    "stableAssetId": "pilot/character-c-3d-structure",
    "revision": "r04",
    "candidateId": "G-connected-human",
    "sourceBlendSha256": "89CC81C77C5CFD558011503514C833B45619B87A9841BA38E00573431569047D",
    "meshSha256": "50D041E0F3988FBEFB119ED4B5C621A4ACC5608EFA4CDEC7C298A0C44FCAF92F",
    "rigRestSha256": "E5F4674697DA16EA2418C5501DAA8A8E0AA3AB9C7E646C7F5EE20023AF49368F",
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


def profile(
    profile_id: str,
    display_name: str,
    role: str,
    gender: str,
    palette_id: str,
    hair_style: str,
    top_style: str,
    colors: dict[str, str],
    *,
    facial_hair: str = "none",
    eyewear: str = "none",
    top_pattern: str = "solid",
) -> dict[str, Any]:
    return {
        "id": profile_id,
        "displayName": display_name,
        "role": role,
        "gender": gender,
        "paletteId": palette_id,
        "hairStyle": hair_style,
        "facialHair": facial_hair,
        "eyewear": eyewear,
        "topStyle": top_style,
        "topPattern": top_pattern,
        "colors": colors,
    }


PROFILES = [
    profile(
        "founder-kang-dohyeon", "강도현", "founder", "male", "founder-plaid-r01",
        "shaggy", "flannel", {
            "skin": "#D7A071", "hair": "#2A211D", "top": "#703A3B", "topAccent": "#263B4A",
            "undershirt": "#303337", "trouser": "#2B2D31", "shoe": "#6B6257", "metal": "#17191C",
        }, facial_hair="bushy-beard", eyewear="round", top_pattern="plaid",
    ),
    profile(
        "researcher-seo-yuna", "서윤아", "researcher-appearance", "female", "teal-cardigan-r01",
        "bob", "cardigan", {
            "skin": "#E2B083", "hair": "#252425", "top": "#376D70", "topAccent": "#E7DDCA",
            "undershirt": "#E7DDCA", "trouser": "#273B51", "shoe": "#493D36", "metal": "#202326",
        }, eyewear="round",
    ),
    profile(
        "researcher-han-jimin", "한지민", "researcher-appearance", "female", "rust-cropped-jacket-r01",
        "low-ponytail", "cropped-jacket", {
            "skin": "#DCAA7F", "hair": "#272322", "top": "#3B3A3C", "topAccent": "#8C4935",
            "undershirt": "#8C4935", "trouser": "#2F3033", "shoe": "#403A35", "metal": "#252629",
        },
    ),
    profile(
        "researcher-oh-minseo", "오민서", "researcher-appearance", "female", "lilac-overshirt-r01",
        "short-wavy", "overshirt", {
            "skin": "#D9A477", "hair": "#302929", "top": "#8A76A2", "topAccent": "#E6E1D8",
            "undershirt": "#E6E1D8", "trouser": "#4B505C", "shoe": "#C2AE94", "metal": "#242428",
        },
    ),
    profile(
        "researcher-kim-taeo", "김태오", "researcher-appearance", "male", "blue-oxford-r01",
        "side-part", "oxford", {
            "skin": "#DDA879", "hair": "#292827", "top": "#6B8FA5", "topAccent": "#B8C8D1",
            "undershirt": "#D8D5CB", "trouser": "#373A3E", "shoe": "#25272A", "metal": "#222428",
        }, eyewear="square",
    ),
    profile(
        "researcher-park-junho", "박준호", "researcher-appearance", "male", "mustard-vest-r01",
        "curly", "sweater-vest", {
            "skin": "#D6A071", "hair": "#2C2723", "top": "#A8782F", "topAccent": "#E2D8C4",
            "undershirt": "#E2D8C4", "trouser": "#5A4233", "shoe": "#42362D", "metal": "#262729",
        },
    ),
    profile(
        "researcher-lee-doyun", "이도윤", "researcher-appearance", "male", "olive-field-r01",
        "buzz", "field-overshirt", {
            "skin": "#C98F65", "hair": "#292623", "top": "#586044", "topAccent": "#282A2B",
            "undershirt": "#282A2B", "trouser": "#292C31", "shoe": "#34302C", "metal": "#202226",
        },
    ),
    profile(
        "researcher-choi-hyunwoo", "최현우", "researcher-appearance", "male", "hoodie-blazer-r01",
        "medium-wavy", "hoodie-blazer", {
            "skin": "#DDAA7B", "hair": "#2B2726", "top": "#373A3F", "topAccent": "#315D8A",
            "undershirt": "#315D8A", "trouser": "#24272B", "shoe": "#25272B", "metal": "#1F2226",
        },
    ),
    profile(
        "researcher-kang-minjae", "강민재", "researcher-appearance", "male", "charcoal-turtleneck-r01",
        "center-part", "turtleneck", {
            "skin": "#D6A071", "hair": "#252424", "top": "#2F3033", "topAccent": "#5C5E62",
            "undershirt": "#2F3033", "trouser": "#9A8B72", "shoe": "#4A3B30", "metal": "#1E2023",
        }, eyewear="rectangular",
    ),
    profile(
        "researcher-lim-sion", "임시온", "researcher-appearance", "male", "moss-workshirt-r01",
        "textured", "work-shirt", {
            "skin": "#D7A273", "hair": "#282725", "top": "#4F644E", "topAccent": "#DED8C8",
            "undershirt": "#DED8C8", "trouser": "#2E4154", "shoe": "#51483B", "metal": "#212326",
        },
    ),
    profile(
        "researcher-bae-jihun", "배지훈", "researcher-appearance", "male", "burgundy-cardigan-r01",
        "undercut", "cardigan", {
            "skin": "#C99066", "hair": "#242323", "top": "#713E48", "topAccent": "#AFC4D0",
            "undershirt": "#AFC4D0", "trouser": "#363A40", "shoe": "#25282B", "metal": "#202225",
        },
    ),
]

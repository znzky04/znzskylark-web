"""Extract rig layers from the 835 x 1487 ComfyUI D cutout or its registered recolour.

The outlines and occlusion repairs are specific to this one plate. They do not
predict new poses. Every visible feature is sampled from the supplied artwork.
"""
import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd


SIZE = (835, 1487)


def outline(points):
    """Anti-aliased alpha matte, using source-pixel coordinates."""
    x, y = np.min(points, axis=0).astype(int) - 2
    w, h = np.max(points, axis=0).astype(int) - [x, y] + 3
    mask = Image.new("L", (w * 4, h * 4))
    ImageDraw.Draw(mask).polygon([(round((a-x)*4), round((b-y)*4)) for a, b in points], 255)
    canvas = Image.new("L", SIZE)
    canvas.paste(mask.resize((w, h), Image.Resampling.BOX), (x, y))
    return np.array(canvas)


def isolate(source, mask):
    rgba = source.copy()
    rgba[:, :, 3] = np.rint(source[:, :, 3] * (mask / 255))
    rgba[rgba[:, :, 3] == 0] = 0
    return rgba


def expand(mask, amount):
    return nd.maximum_filter(mask, amount*2 + 1)


def bleed(source, covered, distance):
    """Extend existing colours only under overlapping plates to allow small travel."""
    d, idx = nd.distance_transform_edt(covered > 0, return_indices=True)
    dest = source.copy()
    dest[covered > 0] = 0
    edge = (d > 0) & (d < distance)
    dest[edge] = source[tuple(idx[:, edge])]
    return dest


def skin_under(original, mask):
    """Restore hidden skin from nearby face pixels. Keep the blush and eyelid folds."""
    x0, x1 = 300, 535
    y0, y1 = 20, 260
    block = original[y0:y1, x0:x1].astype(float)
    removed = mask[y0:y1, x0:x1] > 0
    r, g, b, a = block.transpose(2, 0, 1)
    support = (r > 230) & (g > 186) & (b > 183) & (a > 240) & ~removed
    kernel = 5
    total = nd.gaussian_filter(support.astype(float), kernel)
    nearest = nd.distance_transform_edt(~support, return_distances=False, return_indices=True)
    for channel in block.transpose(2, 0, 1)[:3]:
        filled = nd.gaussian_filter(channel * support, kernel) / np.maximum(total, 1e-9)
        filled[total < 0.0001] = channel[tuple(nearest[:, total < 0.0001])]
        channel[removed] = filled[removed]
    restored = original.copy()
    restored[y0:y1, x0:x1] = np.rint(block)
    return restored


def split(plate):
    # The wrists, headphones and neck stay fixed to the jacket. The fringe and
    # the rear silhouette get separate motion. Overlap with the neck at the jaw.
    body = outline([
        (385, 229), (363, 237), (348, 245), (337, 257), (328, 272),
        (309, 277), (305, 280), (294, 294), (282, 314), (258, 365),
        (237, 415), (218, 463), (206, 490), (202, 506), (201, 518),
        (205, 537), (209, 560), (222, 587), (224, 601), (211, 628),
        (216, 653), (217, 675), (213, 693), (206, 717), (184, 756), (114, 785),
        (110, 1500), (810, 1500), (810, 800), (695, 742), (619, 730),
        (603, 694), (601, 670), (594, 647), (588, 599), (574, 569),
        (575, 534), (572, 522), (574, 480), (572, 434), (572, 403),
        (572, 366), (572, 337), (569, 319), (561, 305), (531, 291),
        (520, 278), (516, 266), (504, 252), (485, 241), (464, 233),
        (456, 230), (449, 203), (400, 209)
    ])
    face = outline([
        (335, 125), (354, 65), (416, 25), (478, 66), (510, 126),
        (511, 152), (509, 164), (501, 174), (493, 182), (489, 184),
        (485, 182), (481, 194), (474, 208), (465, 221), (457, 231),
        (448, 239), (437, 247), (430, 251), (400, 242), (386, 238),
        (376, 232), (369, 225), (362, 216), (356, 215), (345, 208),
        (339, 201), (337, 191)
    ])
    fringe = outline([
        (300, -3), (524, -3), (523, 87), (516, 151), (508, 139),
        (503, 134), (500, 134), (496, 138), (490, 149), (490, 140),
        (486, 128), (481, 119), (474, 110), (469, 99), (461, 94),
        (455, 85), (449, 82), (443, 75), (436, 73), (430, 67), (425, 65),
        (420, 50), (427, 81), (430, 107), (428, 130), (423, 144),
        (419, 150), (423, 139), (409, 155), (416, 136), (403, 157),
        (392, 159), (384, 143), (381, 159), (372, 158), (364, 154),
        (370, 163), (360, 156), (356, 160), (349, 170), (345, 177),
        (340, 180), (338, 189), (330, 173), (310, 145)
    ])
    # Source image left is character right. Eye whites double as iris clips.
    features = {
        "mouth": [(405,217),(409,217),(415,220),(425,220),(432,217),
                  (438,213),(441,208),(445,208),(442,215),(436,220),
                  (429,223),(421,225),(411,224),(405,222)],
        "nose": [(409,191),(411,185),(415,183),(419,193),(417,198),(410,196)],
        "eye_R": [(346,179),(353,172),(363,165),(374,163),(385,166),
                  (396,175),(393,183),(386,189),(375,191),(364,191),(356,187)],
        "iris_R": [(365,164),(374,163),(383,166),(390,171),(393,175),
                   (392,182),(388,188),(381,190),(373,187),(367,182),(364,175)],
        "lash_R": [(339,181),(344,177),(342,174),(344,173),(348,173),
                   (344,169),(349,171),(354,168),(351,164),(357,164),
                   (360,161),(368,162),(375,162),(391,166),(388,167),
                   (397,174),(391,171),(397,178),(387,170),(379,167),
                   (370,166),(361,169),(352,176),(347,180)],
        "lash_lower_R": [(346,177),(350,176),(355,183),(361,188),
                         (366,191),(361,192),(354,187),(350,182)],
        "eye_L": [(432,164),(441,153),(453,144),(467,140),(479,142),
                  (476,153),(471,162),(464,169),(454,172),(443,171)],
        "iris_L": [(441,151),(450,145),(462,140),(467,149),(466,160),
                   (462,166),(457,170),(447,170),(442,167),(440,161)],
        "lash_L": [(430,165),(436,155),(430,160),(440,147),(453,139),
                   (457,132),(460,129),(457,136),(470,135),(477,129),
                   (472,136),(483,136),(479,139),(488,142),(481,145),
                   (477,153),(476,147),(477,144),(469,142),(460,143),
                   (452,146),(443,153),(437,157),(432,165)],
        "lash_lower_L": [(476,146),(481,143),(477,154),(474,158),(478,159),
                         (473,160),(469,165),(465,166),(470,161),(474,154)],
        "brow_L": [(426,130),(434,123),(446,117),(458,113),
                   (463,114),(451,117),(440,122),(432,128),(427,132)]
    }
    masks = {name: outline(coords) for name, coords in features.items()}
    # The other brow crosses the blonde fringe. Keep it registered with the
    # original bangs to avoid duplicating a hairline above the right eye.
    cover = np.maximum.reduce([body, face, fringe])
    base = np.maximum.reduce(list(masks.values()))
    clear = skin_under(plate, np.maximum(expand(base, 1), expand(fringe, 1)))
    head = isolate(clear, face)
    # Keep only the small part of the hidden forehead needed during turns.
    head[nd.minimum_filter(fringe, 21) > 0] = 0
    layers = {
        "hair_back": bleed(plate, cover, 22),
        "body": bleed(isolate(plate, body), face, 15),
        "face": head,
    }
    for name, mask in masks.items():
        texture = isolate(plate, mask)
        if name.startswith("eye_"):
            # Replace hidden iris pixels with samples of the adjacent sclera.
            side = name[-1]
            region = expand(masks["iris_" + side], 1) > 0
            area = region & (mask > 0)
            white = plate[182:188, 361:366] if side == "R" else plate[151:157, 469:473]
            texture[area, :3] = np.median(white[:, :, :3], axis=(0, 1))
        layers[name] = texture
    layers["hair_front"] = isolate(plate, expand(fringe, 1))
    return layers


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("plate", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    image = Image.open(args.plate)
    if image.size != SIZE or "A" not in image.getbands():
        raise ValueError(f"Expected {SIZE} with transparency, got {image.size} {image.mode}")
    layers = split(np.asarray(image.convert("RGBA")))
    args.output.mkdir(parents=True, exist_ok=True)
    for name, data in layers.items():
        layer = Image.fromarray(data)
        if not layer.getbbox():
            raise ValueError(f"Empty layer {name}")
        layer.save(args.output / f"{name}.png", compress_level=3)
    (args.output / "order.json").write_text(json.dumps(list(layers), indent=2), encoding="utf8")
    print(f"Extracted {len(layers)} registered layers under {args.output}")


if __name__ == "__main__":
    main()

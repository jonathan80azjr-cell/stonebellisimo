# Digital showroom: Blender handoff

**Status: not started.** The footage is sorted and ready to bring into Blender. No Blender scene, model or camera track exists yet.

**Goal:** a digital version of the Stone Bellisimo shop that a visitor can move through, with real stone and finished work on show.

## Where the footage is

The full-quality files are not in this repo. The repo is public, the files are large and the crew is recognisable in them. They are on the Archive Studios Mac:

```
~/archive-demos/stone-bellisimo/blender/        about 710 MB
  1-originals-hdr/      7 iPhone originals, picture untouched (HDR)
  2-working-sdr/        the same 7 clips, ready for Blender
  3-stills/             the sharpest frame from every half second, 240 JPGs
  4-finished-work/      10 photos of finished kitchens, vanities and fireplaces
  contact_####.jpg      one overview strip per clip
  CHECKSUMS.txt         to confirm a copy arrived intact
```

The iPhone files recorded the shop's GPS position. It has been removed from every copy in this folder, along with the sound. The files in Downloads still contain it, so share this folder and not those.

There is only one copy. Put it on a drive or in Google Drive before relying on it.

## Which files to use

Use `2-working-sdr` in Blender.

| | Working copies | Originals |
| --- | --- | --- |
| Size | 1080 x 1920, upright | 1920 x 1080 with a rotate flag, which some programs ignore |
| Frame rate | exactly 30 | about 29.97, slightly uneven |
| Colour | Rec.709, normal range | HLG HDR, 10-bit |
| Format | H.264, every frame a keyframe, so scrubbing is quick | HEVC |

In Blender set the frame rate to **30**, the resolution to **1080 x 1920** and the clip colour space to **sRGB** or **Rec.709**. Set View Transform to **Standard** when matching the footage; AgX and Filmic will change its colours. Go back to the originals only if HDR lighting is needed.

## What each clip gives us

Times are in seconds. The frame number in Blender is roughly the time x 30, plus 1.

| Clip | Length | Shows | Best part | Use it for |
| --- | --- | --- | --- | --- |
| **1249** | 13.3 | One walk: street, under the sign, forklift, tables and slabs | 0 to 8.8 | Main camera track and room layout. Blurry near 9.0 to 9.3, 10.2 to 11.0 and 11.7 to 12.8 |
| **1248** | 6.2 | Pan across the front: sign, bay door, brick, window | All of it | Modelling the building front |
| **1245** | 37.6 | A full slab on the hoist, guided by the crew | 15 to 29 | Slab size and thickness, hoist, ceiling beams |
| **1246** | 21.2 | Forklift, slab behind, wood work table | 2 to 18 | Back wall, roof, table. The camera barely moves |
| **1247** | 7.2 | Crew at the tables, then a pan to the slabs | All of it | Table area and slab storage |
| **1243** | 16.3 | Forklift and a standing slab, then a man walking off | 0 to 13 | Forklift and side wall. A phone number on a hoodie shows after 13.3 |
| **1244** | 16.4 | Forklift, crew, wide view of the shop | 0 to 5.3 | Ceiling, lights, far wall. Fast blurry pan at 7 to 9.5 |

## What this footage can and cannot do

- **Can:** guide a hand-built model of the shop, give a camera path to follow, and supply colour and lighting reference.
- **Probably can:** a camera track of the first 8.8 seconds of 1249. This is untested. People and the forklift move through the shot, so tracking points need to sit on walls, floor and beams.
- **Cannot:** produce a full automatic 3D scan. There is too little overlap, too much blur, and nobody filmed around the objects.
- **Cannot:** give accurate stone surfaces. No slab was shot flat, straight on and evenly lit. Slabs need their own photos.

## Suggested order of work

1. **Measure.** Get the numbers below. Without one real measurement the scale is a guess.
2. **Block out.** Simple boxes for the front, bay door, room, beams, tables and slab racks, using 1248, 1249 and 1244.
3. **Track.** Try frames 1 to 264 of 1249. The phone's stabilisation shifts the lens slightly, so let Blender solve the focal length instead of typing one in. If the error stays above about 1 pixel, animate the camera by hand along the same path.
4. **Decide the look.** Real working shop, or a cleaner showroom inspired by it. This is the owner's call and changes everything after it.
5. **Stone.** Build slab materials from new flat photos.
6. **Light and detail.** Match the daylight at the door and the tube lights inside.
7. **Deliver.** Either rendered frames that drop into the walk already on this homepage, or a real-time GLB model. Rendered frames are the simpler choice and look best on phones.

## Still needed from the shop

**Measurements**

- [ ] Bay door width and height
- [ ] Room length, width and ceiling height
- [ ] One work table: length, width, height
- [ ] A standard slab: length, height, thickness

**Decisions**

- [ ] Real shop or idealised showroom
- [ ] Which stones to show, by name
- [ ] Should people appear? If so, get their OK

## What to film next

For the better camera. This list also covers what the website needs.

1. **The walk, twice.** Street to tables in one slow take, on a gimbal, about 30 seconds. Once upright, once sideways.
2. **The room, empty.** Same walk with no people and the forklift parked. This is the most useful clip for tracking.
3. **Around the room.** Walk the walls slowly with the camera facing in, overlapping each view by about 70%.
4. **Slabs, flat on.** One photo per stone, camera square to the slab, no flash, even light, whole slab in frame. Add a close-up with a tape measure.
5. **The front.** Straight on from across the street, with no cars in the way.

Lock exposure, focus and white balance. Use 4K, a shutter of 1/120 or faster, and turn HDR off. Send the original files by AirDrop or Drive, since text messages and WhatsApp shrink them.

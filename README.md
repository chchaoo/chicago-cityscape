# Chicago — An Interactive Cityscape

Fly in from Lake Michigan at sunset, follow the Chicago River between the towers, or watch the Centennial Wheel turn at twilight. Explore downtown Chicago in real time, right in your browser.

**[Explore Chicago online](https://chchaoo.github.io/chicago-cityscape/)** · [Download the offline HTML](https://github.com/chchaoo/chicago-cityscape/releases/latest/download/Chicago.html) · [Complete project](https://github.com/chchaoo/chicago-cityscape/releases/latest/download/Chicago-Complete.zip) · [Six 4K wallpapers](https://github.com/chchaoo/chicago-cityscape/releases/latest/download/Chicago-4K-Wallpapers.zip)

Created by GPT-6.3 Astra

[![The interactive lakefront view at sunset, with Willis Tower and the skyline reflected in Lake Michigan](docs/images/Chicago-Preview.jpg)](https://chchaoo.github.io/chicago-cityscape/)

## Start at the lakefront

Open the online city or download `Chicago.html` and open it in a recent desktop version of Chrome or Edge. The download includes the city, skies, fonts and audio engine in one file. It works offline without an installation or local server.

1. **Take the tour.** Switch on sound, enter full screen and select **Start tour**. The light changes as the camera moves between nine viewpoints. Press **Space** to pause or drag the scene to take control.
2. **Follow the river.** Press **0** to fly 3.02 km from the harbor through downtown. Drag the slider to stop at a bridge. Use the arrow buttons to move along the route.
3. **Find a landmark.** Open **Explore → Landmarks** to visit any of 30 sites. Search for `bean` to see the skyline reflected in Cloud Gate. Click the round map to choose your own destination.
4. **Save a photograph.** The camera button exports a PNG without the controls. A 16:9 window produces a 3840 × 2160 image.

## Six views from the city

![Six in-app photographs of the lakefront, Navy Pier, Willis Tower, the river at blue hour, snow near Marina City and the Loop at night](docs/images/Chicago-Postcards.jpg)

To recreate the snowy river view, press **0**, drag the slider to **1.87 km**, select **Twilight** and choose **Snow** from the weather menu. Leave the camera in place and switch to **Rain** or **Lake mist** to see how the reflections change.

## Controls

| Action | Control |
|---|---|
| Orbit around the current point | Drag |
| Zoom | Wheel or pinch |
| Pan | Right-drag, Shift-drag or drag with two fingers |
| Fly forward or backward | W / S |
| Fly left or right | A / D |
| Ascend or descend | E / Q |
| Look around | Arrow keys |
| Visit a landmark | Click a named tower or use Explore → Landmarks |
| Focus on the ground or a rooftop | Double-click |
| Select a saved view | 1 through 9 or Explore → Views |
| Fly the Chicago River | 0 |
| Start, pause or resume | Space |
| Hide or show controls | H |
| Reset the camera and lighting | Home or the Chicago emblem |

The city requires WebGL 2 and graphics acceleration. If movement feels slow, open **Controls & credits** with the information button and change **Render quality** to **Balanced** or **Light**. If the keyboard shortcuts stop working, close the search or map panel first.

## How the city works

Three.js renders the scene with custom shaders for the skyline, streets, water and sky. Trains run above the Loop, boats follow the river and 23,000 procedurally placed trees line the streets and parks. Web Audio generates the optional music, wind and rain locally.

The central map extract covers roughly 6.8 × 8.3 km, including part of Lake Michigan. Its 26,504 building sections are supplemented by 7,143 outlying sections. One building may have several sections. Custom models replace overlapping geometry at selected landmarks.

Some heights are inferred. Facades, rooflines, bridge grades, vegetation, lighting, weather and traffic are artistic approximations. Camera collision detection is approximate near facades and elevated structures.

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), © [OpenMapTiles](https://openmaptiles.org/), via [OpenFreeMap](https://openfreemap.org/). The derived [map database](data/) is available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). See [Credits](CREDITS.md) for the architecture references, sky photography, software and typefaces. Consult [Licensing](LICENSE.md) and [Third-party notices](THIRD_PARTY_NOTICES.md) for terms.

## Build from source

With Node.js and npm installed, run the following from the project root. The build uses the included map snapshot and writes `Chicago.html` to that directory.

```sh
npm ci
npm run build
```

With Google Chrome installed, run `npm test` after building. Playwright opens the local HTML with networking disabled and exercises the controls, landmark search, river flight, weather and downloads. It stores screenshots and a PNG export in `work/`.

To package the page, run `python scripts/distribute.py` with Python 3.12. The script checks the embedded data and writes the site to `dist/site/`. Add `--release` to build both ZIPs and checksums from six images in `Postcards/`. The complete project download includes those images. To capture new ones, run `node scripts/photos.mjs` with Chrome and FFmpeg installed.

<details>
<summary>Optional · Refresh the map data</summary>

The included snapshot preserves alignment with the custom architecture. Refreshing the map downloads data from OpenFreeMap and replaces the local processed files. Newer building outlines may need adjustments near landmarks.

Use Python 3.12 with `requests`, `mapbox-vector-tile`, `numpy` and `shapely` 2.1 or later. Run these commands from the project root.

```sh
python scripts/geotiles.py
python scripts/geography.py
python scripts/buildings.py --download
python scripts/geotrees.py
npm run build
```

</details>

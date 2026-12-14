# Chicago • Credits

Created by GPT-6.3 Astra

## Geography

The offline database uses © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), © [OpenMapTiles](https://openmaptiles.org/) and [OpenFreeMap](https://openfreemap.org/). The source is the OpenFreeMap November 22, 2026 planet extract. All geographic data derived from that extract is available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/).

The model combines reprojected and simplified building parts, mapped shorelines and land use, merged linework, inferred widths, occasional height corrections and procedurally placed vegetation. The four JSON data files in the source package contain this database. For a copy directly from the app, open **Controls & credits**, expand **About the city & sources**, then choose **Save map data**.

## Architecture and transit

The landmarks were built in code. The city uses approximate dimensions, stylized facades and simulated activity. The street network and water polygon data determine the main geography. Published sources informed the design of the landmarks and routes.

- [Chicago Architecture Center](https://www.architecture.org/online-resources/buildings-of-chicago/) for building profiles, including [Marina City](https://www.architecture.org/online-resources/buildings-of-chicago/marina-city/) and [Aon Center](https://www.architecture.org/online-resources/buildings-of-chicago/aon-center/).
- [Skidmore, Owings & Merrill](https://www.som.com/projects/875-north-michigan-avenue-formerly-john-hancock-center/) for 875 North Michigan Avenue.
- [Kohn Pedersen Fox](https://www.kpf.com/project/900-north-michigan-avenue) for 900 North Michigan Avenue.
- [Navy Pier](https://navypier.org/support-the-pier/articles/behind-the-scenes-at-the-centennial-wheel/) for the Centennial Wheel.
- [List of tallest buildings in Chicago](https://en.wikipedia.org/wiki/List_of_tallest_buildings_in_Chicago) for selected heights and completion years.
- [Chicago Transit Authority](https://www.transitchicago.com/brownline/) for downtown transit context.
- [Choose Chicago](https://www.choosechicago.com/travel-trade/chicago-group-itineraries/chicago-waterfront-experiences/) for the waterfront itinerary.

## Sky photography

Four [CC0](https://polyhaven.com/license) panoramas from Poly Haven were tone-mapped, cropped and color graded for the simulation. These are artistic skies from other locations.

- [Kloppenheim 05](https://polyhaven.com/a/kloppenheim_05_puresky) and [Kloppenheim 06](https://polyhaven.com/a/kloppenheim_06_puresky) by Greg Zaal and Jarod Guest.
- [Belfast Sunset](https://polyhaven.com/a/belfast_sunset_puresky) by Dimitrios Savva, Greg Zaal and Jarod Guest.
- [Qwantani Night](https://polyhaven.com/a/qwantani_night_puresky) by Greg Zaal and Jarod Guest.

## Software, sound and type

The WebGL renderer is built with [Three.js](https://threejs.org/). [fflate](https://github.com/101arrowz/fflate) decompresses the embedded map database. Instrument Serif, DM Sans and IBM Plex Mono are distributed through Fontsource under the SIL Open Font License. Full notices are included in the app's **Save license notices** download.

The optional music, bass, reverb, wind and rainfall are generated locally using Web Audio. No streaming audio or external recordings are required.

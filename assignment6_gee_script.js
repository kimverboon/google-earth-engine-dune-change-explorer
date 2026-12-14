// digital earth: big earth data concepts - assignment 6
// def aoi
var lng = 10.407; 
var lat = 57.649;
var point = ee.Geometry.Point(lng, lat); 
var aoi = point.buffer(6000); // 5km buffer around point

// download the harmonized sentinel-2 imagery collection
var s2 = ee.ImageCollection('COPERNICUS/S2_HARMONIZED');
// try with landsat instead

// before image
// filter collection by location, date boundaries and cloud cover %
var s2_filtered_before = s2.filterBounds(aoi)
    .filterDate('2021-06-01','2021-09-01')
    .filterMetadata('CLOUDY_PIXEL_PERCENTAGE', 'less_than', 20);
    
// Pick first image from the sorted and filtered collection
// var image_before = ee.Image(sorted.first()); only loads half

// creating a mosaic
var image_before = s2_filtered_before
    .sort('CLOUDY_PIXEL_PERCENTAGE', false)
    .mosaic()
    .clip(aoi);
    
// after image - same repeated
// filter collection by location, date boundaries and cloud cover %
var s2_filtered_after = s2.filterBounds(aoi)
    .filterDate('2026-06-01','2026-09-01')
    .filterMetadata('CLOUDY_PIXEL_PERCENTAGE', 'less_than', 20);

// creating a mosaic
var image_after = s2_filtered_after
    .sort('CLOUDY_PIXEL_PERCENTAGE', false)
    .mosaic()
    .clip(aoi);

// check number of images   
// print('before img:', s2_filtered_before.size());
// print('after img:', s2_filtered_after.size());

// define visualization param (inspecter tool to inspect val)
var vizParams = {bands:['B4','B3','B2'], min:100, max:[5000, 5000, 5000]};
var ndviParams = {min: -0.5, max: 0.9, palette: ['red', 'yellow', 'green']};
var bsiParams =  {min: -0.5, max: 0.5, palette: ['blue', 'white', 'orange', 'red']};

// calculate ndvi
// for sentinel-2, nir is b8 and red is b4
// var ndvi = image_before.normalizedDifference(['B8', 'B4']).rename('NDVI');
var ndvi_before = image_before.normalizedDifference(['B8', 'B4']).rename('NDVI');
var ndvi_after = image_after.normalizedDifference(['B8', 'B4']).rename('NDVI');

//var ndwi = image_before.normalizedDifference(['B3', 'B8']).rename('NDWI');
// bare ground candidate mask by masking out vegetation and water so bare soil stands out
//var bareMask_before = ndvi_before.lt(0.2).and(ndwi.lt(0));

var bsi_before = image_before.expression('((swir+red)-(nir+blue))/((swir+red)+(nir+blue))', {
  'swir':image_before.select('B11'),
  'red':image_before.select('B4'),
  'nir':image_before.select('B8'),
  'blue':image_before.select('B2')}).rename('BSI');

var bsi_after = image_after.expression('((swir+red)-(nir+blue))/((swir+red)+(nir+blue))', {
  'swir':image_after.select('B11'),
  'red':image_after.select('B4'),
  'nir':image_after.select('B8'),
  'blue':image_after.select('B2')}).rename('BSI');


// moving onto the UI part now

// create linkedmap
var leftMap = ui.Map();
leftMap.setCenter(lng, lat, 13);

var rightMap = ui.Map();
rightMap.setCenter(lng, lat, 13);

var linkedMap = ui.Map.Linker([leftMap, rightMap]);

// update maps based on selector
function updateMap(indexSelector){
  leftMap.layers().reset([]);
  rightMap.layers().reset([]);
  
  if (indexSelector == "natural colour composite"){
    leftMap.layers().add(ui.Map.Layer(image_before, vizParams, "Råbjerg Mile, 2021"));
    rightMap.layers().add(ui.Map.Layer(image_after, vizParams, "Råbjerg Mile, 2026" ));
  }
  else if (indexSelector == "ndvi"){
    leftMap.layers().add(ui.Map.Layer(ndvi_before, ndviParams, "NDVI Råbjerg Mile, 2021"));
    rightMap.layers().add(ui.Map.Layer(ndvi_after, ndviParams, "NDVI Råbjerg Mile, 2026" ));
  }
  else if (indexSelector == "bsi"){
    leftMap.layers().add(ui.Map.Layer(bsi_before, bsiParams, "BSI Råbjerg Mile, 2021"));
    rightMap.layers().add(ui.Map.Layer(bsi_after, bsiParams, "BSI Råbjerg Mile, 2026" ));
  }
}

var composites = ['natural colour composite', 'ndvi', 'bsi']
// dropdown for the years and setting natural col as default
var compositeSelector = ui.Select({items:composites, value:'natural colour composite', placeholder: 'select a composite/index', onChange:updateMap});

// control panel
var titel = ui.Label({
  value:"Råbjerg Mile Dune Change Explorer"});
 

var omschrijving = ui.Label("Welcome to the Råbjerg Mile dune change explorer! \n" +
"Select a composite or index to compare the changes over the course of the last five years. On the left a mosaic of 2021 imagery is and to the right a mosaic of 2026 imagery is loaded");

var controlPanel = ui.Panel({widgets:[titel, omschrijving, compositeSelector],
  style:{width:'280px', padding:'10px'}
});

// create split map as done in practical
var splitPanel = ui.SplitPanel({
  firstPanel: linkedMap.get(0),
  secondPanel: linkedMap.get(1),
  orientation: 'horizontal',
  wipe: true,
  style: {stretch: 'both'}
});

// add to the app
var result = ui.Panel({widgets:[controlPanel, splitPanel],
  layout:ui.Panel.Layout.flow('horizontal'),
  style:{stretch:'both'}
});

ui.root.widgets().reset([result]);
// set default to natural col
updateMap('natural colour composite');

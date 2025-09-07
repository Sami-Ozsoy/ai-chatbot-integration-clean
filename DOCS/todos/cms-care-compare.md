First get the details for the zip:
Request URL
https://www.medicare.gov/api/care-compare/geocode/search?query=10002
Request Method
GET
Status Code
200 OK
Remote Address
23.66.206.187:443
Referrer Policy
strict-origin-when-cross-origin

Response
[
{
"lon": -73.990281,
"lat": 40.719105,
"type": "postcode",
"city": "New York",
"state": "NY",
"zipcode": "10002",
"relevance": 1
}
]

===

Then search by name:
Request URL
https://www.medicare.gov/api/care-compare/suggestion
Request Method
POST
Status Code
200 OK
Remote Address
23.66.206.187:443
Referrer Policy
strict-origin-when-cross-origin

Payload
{"query":"west","types":["NursingHome"],"filters":{"radiusSearch":{"coordinates":{"lon":-73.990281,"lat":40.719105},"radius":25}},"suggestionLimit":6,"relevantSpecialtyLimit":4,"recommendedSpecialtyLimit":2}

Response
{
"sl_translate": "specialty",
"NursingHome": {
"results": [
{
"id": "c0b74ade-21c6-4241-94e3-b82c5d0c152e",
"rank": 0.051389836,
"lon": -74.00475,
"lat": 40.72864,
"geom": {
"crs": {
"type": "name",
"properties": {
"name": "EPSG:4326"
}
},
"type": "Point",
"coordinates": [
-74.00475,
40.72864
]
},
"distance": 1.005,
"name": "West Village Rehabilitation and Nursing Center",
"type": "NursingHome",
"providerId": "335027",
"firstName": null,
"lastName": null,
"sortName": "West Village Rehabilitation and Nursing Center",
"data": {
"location": "New York, NY"
}
},
{
"id": "275196f2-8d09-4474-a0c1-684ebd7e53c2",
"rank": 0.048089836,
"lon": -73.74879,
"lat": 40.59569,
"geom": {
"crs": {
"type": "name",
"properties": {
"name": "EPSG:4326"
}
},
"type": "Point",
"coordinates": [
-73.74879,
40.59569
]
},
"distance": 15.283,
"name": "West Lawrence Care Center, L L C",
"type": "NursingHome",
"providerId": "335737",
"firstName": null,
"lastName": null,
"sortName": "West Lawrence Care Center, L L C",
"data": {
"location": "Far Rockaway, NY"
}
},
{
"id": "3c1c71d5-5f74-4a74-8ac3-b568ba2b20a6",
"rank": 0.055811062,
"lon": -74.28285,
"lat": 40.77173,
"geom": {
"crs": {
"type": "name",
"properties": {
"name": "EPSG:4326"
}
},
"type": "Point",
"coordinates": [
-74.28285,
40.77173
]
},
"distance": 15.778,
"name": "Alaris Health at West Orange",
"type": "NursingHome",
"providerId": "315449",
"firstName": null,
"lastName": null,
"sortName": "Alaris Health at West Orange",
"data": {
"location": "West Orange, NJ"
}
},
{
"id": "88ba1b1c-4423-4ac9-aa2f-bab700749fb9",
"rank": 0,
"lon": -73.82641,
"lat": 40.91246,
"geom": {
"crs": {
"type": "name",
"properties": {
"name": "EPSG:4326"
}
},
"type": "Point",
"coordinates": [
-73.82641,
40.91246
]
},
"distance": 15.869,
"name": "Westchester Center for Rehabilitation & Nursing",
"type": "NursingHome",
"providerId": "335459",
"firstName": null,
"lastName": null,
"sortName": "Westchester Center for Rehabilitation & Nursing",
"data": {
"location": "Mount Vernon, NY"
}
},
{
"id": "c498d7ab-39a1-4bfb-a580-72cf628e4108",
"rank": 0.051389836,
"lon": -74.28665,
"lat": 40.85814,
"geom": {
"crs": {
"type": "name",
"properties": {
"name": "EPSG:4326"
}
},
"type": "Point",
"coordinates": [
-74.28665,
40.85814
]
},
"distance": 18.266,
"name": "Complete Care at West Caldwell LLC",
"type": "NursingHome",
"providerId": "315247",
"firstName": null,
"lastName": null,
"sortName": "Complete Care at West Caldwell LLC",
"data": {
"location": "West Caldwell, NJ"
}
},
{
"id": "cdfc089d-8f8c-4ec8-aab5-243a8079a823",
"rank": 0,
"lon": -74.32813,
"lat": 40.62521,
"geom": {
"crs": {
"type": "name",
"properties": {
"name": "EPSG:4326"
}
},
"type": "Point",
"coordinates": [
-74.32813,
40.62521
]
},
"distance": 18.895,
"name": "Complete Care at Westfield, LLC",
"type": "NursingHome",
"providerId": "315122",
"firstName": null,
"lastName": null,
"sortName": "Complete Care at Westfield, LLC",
"data": {
"location": "Westfield, NJ"
}
}
],
"total": 6
}
}

===

Let's say we pick:
"name": "West Village Rehabilitation and Nursing Center",
"type": "NursingHome",
"providerId": "335027",

Then query:
Request URL
https://www.medicare.gov/api/care-compare/nursing-home/335027?lat=40.719105&lon=-73.990281
Request Method
GET
Status Code
200 OK
Remote Address
23.66.206.187:443
Referrer Policy
strict-origin-when-cross-origin

Response
{
"sl_translate": "footnote,ownershipType,sprinklerSystemsInAllRequiredAreas,nursingHomeType,withResidentAndFamilyCouncil",
"averageNumberOfResidentsInCertifiedBedsFootnotes": null,
"overallRatingFootnotes": null,
"healthInspectionRatingFootnotes": null,
"qmRatingFootnotes": null,
"staffingRatingFootnotes": null,
"longStayQMRatingFootnotes": [
{
"code": 2,
"footnote": "Not enough data available to calculate a star rating."
}
],
"shortStayQMRatingFootnotes": null,
"ptStaffingFootnotes": null,
"nursingStaffTurnoverFootnotes": null,
"registeredNurseTurnoverFootnotes": null,
"administratorTurnoverFootnotes": null,
"dateImported": "2025-07-23T12:15:07.586Z",
"hash": "e7acc790803dcee607fdfb78e9260cff",
"id": "c0b74ade-21c6-4241-94e3-b82c5d0c152e",
"providerId": "335027",
"addressLine1": "214 W Houston Street",
"addressCity": "New York",
"addressState": "NY",
"addressZipcode": "10014",
"phone": "2123379400",
"geocodeSource": "smartystreets_strict",
"lon": -74.00475,
"lat": 40.72864,
"distance": 1.005,
"name": "West Village Rehabilitation and Nursing Center",
"ownershipType": "For profit - Limited Liability company",
"numberOfCertifiedBeds": 105,
"specialFocusStatus": null,
"processingDate": "2025-07-01",
"averageNumberOfResidentsInCertifiedBedsFootnote": null,
"nursingHomeType": "Medicare and Medicaid",
"providerResidesInHospital": false,
"legalBusinessName": "Village Acquisition I LLC",
"continuingCareRetirementCommunity": false,
"withResidentAndFamilyCouncil": "Both",
"sprinklerSystemsInAllRequiredAreas": "Yes",
"overallRating": "5",
"overallRatingFootnote": null,
"healthInspectionRating": 4,
"healthInspectionRatingFootnote": null,
"qmRating": 5,
"qmRatingFootnote": null,
"staffingRating": 2,
"staffingRatingFootnote": null,
"numberOfFacilityReportedIncidents": 0,
"numberOfSubstantiatedComplaints": 2,
"numberOfCitationsFromInfectionControlInspections": null,
"numberOfFines": 2,
"numberOfPaymentDenials": 0,
"citedForAbuse": false,
"longStayQMRating": null,
"shortStayQMRating": 5,
"longStayQMRatingFootnote": "2",
"shortStayQMRatingFootnote": null,
"ptStaffingFootnote": null,
"ratingCycleOneStandardHealthSurveyDate": "2024-08-07",
"ratingCycleOneTotalHealthDeficiencies": 2,
"ratingCycleTwoStandardHealthSurveyDate": "2022-08-22",
"ratingCycleTwoTotalHealthDeficiencies": null,
"ratingCycleThreeStandardHealthSurveyDate": null,
"ratingCycleThreeTotalHealthDeficiencies": null,
"changedOwnershipInLast12Months": false,
"nurseStaffHoursWeekend": "4.02795",
"registeredNurseHoursWeekend": "1.23252",
"nursingStaffTurnover": "47.3",
"nursingStaffTurnoverFootnote": null,
"registeredNurseTurnover": "72.2",
"registeredNurseTurnoverFootnote": null,
"administratorsWhoHaveLeft": "0",
"administratorTurnoverFootnote": null,
"affiliatedEntityName": null,
"affiliatedEntityId": null,
"chainName": null,
"chainId": null,
"numberOfFacilitiesInChain": null,
"chainAverageOverall5StarRating": null,
"chainAverageHealthInspectionRating": null,
"chainAverageStaffingRating": null,
"chainAverageQmRating": null,
"locations": [
{
"id": "c0b74ade-21c6-4241-94e3-b82c5d0c152e",
"addressLine1": "214 W Houston Street",
"addressCity": "New York",
"addressState": "NY",
"addressZipcode": "10014",
"phone": "2123379400",
"geocodeSource": "smartystreets_strict",
"lon": -74.00475,
"lat": 40.72864,
"provider_id": "335027",
"isContextual": true
}
]
}

---

Request URL
https://www.medicare.gov/api/care-compare/measures/nursing-home/335027
Request Method
GET
Status Code
200 OK
Remote Address
23.66.206.187:443
Referrer Policy
strict-origin-when-cross-origin

Response
{
"sl_translate": "footnote,label,description,measureName,measureDescription,sectionTitle,sectionDescription,categoryTitle,categoryDescription",
"healthInspection": [
{
"measureId": "cycle1TotalHealthDeficiencies",
"value": 2,
"valueDate": "2024-08-07",
"stateValue": 7.2,
"nationalValue": 9.5,
"startDate": "2024-07-01",
"endDate": "2025-06-30",
"infectionControlStartDate": "2024-07-01",
"infectionControlEndDate": "2025-06-30"
}
],
"fireSafetyInspection": [
{
"measureId": "cycle1TotalFireSafetyDeficiencies",
"value": 0,
"valueDate": "2024-08-07",
"stateValue": 5.5,
"nationalValue": 4.8
}
],
"staffing": [
{
"measureId": "averageNumberOfResidentsInCertifiedBeds",
"value": 99.6,
"stateValue": 166.2,
"nationalValue": 84.6,
"footnotes": null
},
{
"measureId": "reportedCNAHoursPerResidentPerDay",
"value": 2.63208,
"stateValue": 2.16,
"nationalValue": 2.3,
"footnotes": null
},
{
"measureId": "reportedLPNHoursPerResidentPerDay",
"value": 0.30763,
"stateValue": 0.78,
"nationalValue": 0.87,
"footnotes": null
},
{
"measureId": "reportedRNHoursPerResidentPerDay",
"value": 1.53612,
"stateValue": 0.6906,
"nationalValue": 0.67773,
"footnotes": null
},
{
"measureId": "reportedLicensedHoursPerResidentPerDay",
"value": 4.47583,
"stateValue": 3.63664,
"nationalValue": 3.84896,
"footnotes": null
},
{
"measureId": "reportedPTHoursPerResidentPerDay",
"value": 0.17708,
"stateValue": 0.12,
"nationalValue": 0.07,
"footnotes": null
},
{
"measureId": "nurseStaffHoursWeekend",
"value": "4.02795",
"stateValue": "3.17557",
"nationalValue": "3.40399",
"footnotes": null
},
{
"measureId": "registeredNurseHoursWeekend",
"value": "1.23252",
"stateValue": "0.46",
"nationalValue": "0.47",
"footnotes": null
},
{
"measureId": "nursingStaffTurnover",
"value": "47.3",
"stateValue": "40.6",
"nationalValue": "46.9",
"footnotes": null
},
{
"measureId": "registeredNurseTurnover",
"value": "72.2",
"stateValue": "40.0",
"nationalValue": "43.8",
"footnotes": null
},
{
"measureId": "administratorsWhoHaveLeft",
"value": "0",
"stateValue": "0.4",
"nationalValue": "0.5",
"footnotes": null
}
],
"ownership": [
{
"dateImported": "2025-07-23T12:35:46.505Z",
"hash": "26dc1ba7b7a9b18031b1ab5fd1ba26bb",
"id": "e4a5159d-0ff6-46b3-83a8-3d11e96ffbc1",
"providerId": "335027",
"ownerType": "Individual",
"ownerName": "RUTENBERG, SOLOMON",
"ownershipPercentage": "NOT APPLICABLE",
"roleDescription": "CORPORATE OFFICER",
"associationDate": "since 03/05/2021"
},
{
"dateImported": "2025-07-23T12:35:46.505Z",
"hash": "e127ab6d323f9e0a40312638b6648054",
"id": "8f6f6858-e173-48ea-90e6-d35e77a78dea",
"providerId": "335027",
"ownerType": "Individual",
"ownerName": "CARILLO, JOSEPH",
"ownershipPercentage": "NOT APPLICABLE",
"roleDescription": "CORPORATE OFFICER",
"associationDate": "since 03/05/2021"
},
{
"dateImported": "2025-07-23T12:35:46.506Z",
"hash": "aa247bac6f36a15abef66a10a2ebde84",
"id": "6d132c4f-3d7a-4f18-a69c-a03250ce1768",
"providerId": "335027",
"ownerType": "Individual",
"ownerName": "SOLOVEY, JIMMY",
"ownershipPercentage": "NOT APPLICABLE",
"roleDescription": "CORPORATE OFFICER",
"associationDate": "since 03/05/2021"
},
{
"dateImported": "2025-07-23T12:35:46.504Z",
"hash": "ff21f7ff539f1f328efc37addaa88e0f",
"id": "14ed109a-3f5b-4b79-bd1c-cac39c14cfc5",
"providerId": "335027",
"ownerType": "Individual",
"ownerName": "SCHRIEBER, MICHAEL",
"ownershipPercentage": "5%",
"roleDescription": "5% OR GREATER DIRECT OWNERSHIP INTEREST",
"associationDate": "since 03/05/2021"
},
{
"dateImported": "2025-07-23T12:35:46.504Z",
"hash": "3a900b5ff0c1907d3458448f89b3a591",
"id": "46a2345f-1188-4bba-9063-2b688f792904",
"providerId": "335027",
"ownerType": "Individual",
"ownerName": "SOLOVEY, ALEX",
"ownershipPercentage": "35%",
"roleDescription": "5% OR GREATER DIRECT OWNERSHIP INTEREST",
"associationDate": "since 03/05/2021"
},
{
"dateImported": "2025-07-23T12:35:46.504Z",
"hash": "80a8f6914434bf050bc060ca89f9f245",
"id": "46b79b17-838c-4cff-ba92-eabe3ce7641e",
"providerId": "335027",
"ownerType": "Individual",
"ownerName": "CARILLO, JOSEPH",
"ownershipPercentage": "5%",
"roleDescription": "5% OR GREATER DIRECT OWNERSHIP INTEREST",
"associationDate": "since 03/05/2021"
},
{
"dateImported": "2025-07-23T12:35:46.504Z",
"hash": "0ac5077c7b2adc0ca1fec6a595d67f86",
"id": "69d717de-53e8-4ce7-8069-f5870d85642a",
"providerId": "335027",
"ownerType": "Individual",
"ownerName": "DEBENEDICTIS, PASQUALE",
"ownershipPercentage": "35%",
"roleDescription": "5% OR GREATER DIRECT OWNERSHIP INTEREST",
"associationDate": "since 03/05/2021"
},
{
"dateImported": "2025-07-23T12:35:46.504Z",
"hash": "56eea0eb1a04f8c3e952e488355c46f5",
"id": "9dd3ed2c-6aa1-4897-8d45-dd01bbb90167",
"providerId": "335027",
"ownerType": "Individual",
"ownerName": "RUTENBERG, SOLOMON",
"ownershipPercentage": "15%",
"roleDescription": "5% OR GREATER DIRECT OWNERSHIP INTEREST",
"associationDate": "since 03/05/2021"
},
{
"dateImported": "2025-07-23T12:35:46.504Z",
"hash": "f4cc79807f61befdaf44eadbe5d7c519",
"id": "7b0b1f2d-5721-481a-be12-0371aec27f73",
"providerId": "335027",
"ownerType": "Individual",
"ownerName": "SOLOVEY, JIMMY",
"ownershipPercentage": "5%",
"roleDescription": "5% OR GREATER DIRECT OWNERSHIP INTEREST",
"associationDate": "since 03/05/2021"
},
{
"dateImported": "2025-07-23T12:35:46.505Z",
"hash": "f01c5cf22cf3e6b0ef31c8d330c100e8",
"id": "ce760237-b366-4707-b578-7643bb274c16",
"providerId": "335027",
"ownerType": "Individual",
"ownerName": "DEROSA, ANTHONY",
"ownershipPercentage": "NOT APPLICABLE",
"roleDescription": "OPERATIONAL/MANAGERIAL CONTROL",
"associationDate": "since 03/05/2021"
},
{
"dateImported": "2025-07-23T12:35:46.505Z",
"hash": "f989ba8913d97cae6e93d1197c531599",
"id": "cf878c54-a502-4bec-b1a9-e5d11593ff87",
"providerId": "335027",
"ownerType": "Individual",
"ownerName": "DEBENEDICTIS, PASQUALE",
"ownershipPercentage": "NOT APPLICABLE",
"roleDescription": "CORPORATE OFFICER",
"associationDate": "since 03/05/2021"
},
{
"dateImported": "2025-07-23T12:35:46.506Z",
"hash": "f891e1f1d7dd02ce858bc927a67ed0d8",
"id": "137f2dcb-cdad-46e5-ba39-0edcfd5c25b1",
"providerId": "335027",
"ownerType": "Individual",
"ownerName": "SOLOVEY, ALEX",
"ownershipPercentage": "NOT APPLICABLE",
"roleDescription": "CORPORATE OFFICER",
"associationDate": "since 03/05/2021"
},
{
"dateImported": "2025-07-23T12:35:46.506Z",
"hash": "cccb5f3f7fdfe628defe491106f034d6",
"id": "625dc217-5ad0-4735-85fd-f001b0b85f6a",
"providerId": "335027",
"ownerType": "Individual",
"ownerName": "SCHRIEBER, MICHAEL",
"ownershipPercentage": "NOT APPLICABLE",
"roleDescription": "W-2 MANAGING EMPLOYEE",
"associationDate": "since 06/25/2018"
}
],
"complaintInspectionDates": [],
"infectionControlInspectionDates": [],
"penalties": {
"fines": [
{
"dateImported": "2025-07-24T22:39:39.178Z",
"hash": "b00c5e802319f2c6f2e3877276b20fbd",
"id": "3e234d5b-1681-400d-ae4a-1b2b00862b0e",
"providerId": "335027",
"penaltyType": "Fine",
"penaltyDate": "2024-02-20",
"fineAmount": "1882"
},
{
"dateImported": "2025-07-24T22:39:39.179Z",
"hash": "381268f4fb6995e5cbbd847a67588270",
"id": "3a62b6d4-0d95-49e0-9a66-0b698d4b6964",
"providerId": "335027",
"penaltyType": "Fine",
"penaltyDate": "2024-01-30",
"fineAmount": "3418"
}
],
"paymentDenials": []
},
"qualityOfResidentCare": [
{
"measureId": "521",
"value": 20.229403,
"nationalValue": "23.350053",
"stateValue": "20.469553",
"footnotes": null
},
{
"measureId": "522",
"value": 9.071125,
"nationalValue": "11.972015",
"stateValue": "9.733631",
"footnotes": null
},
{
"measureId": "551",
"value": null,
"nationalValue": "1.832428",
"stateValue": "1.645837",
"footnotes": [
{
"code": 9,
"footnote": "The number of residents or resident stays is too small to report. Call the facility to discuss this quality measure."
}
]
},
{
"measureId": "552",
"value": null,
"nationalValue": "1.781678",
"stateValue": "1.342938",
"footnotes": [
{
"code": 9,
"footnote": "The number of residents or resident stays is too small to report. Call the facility to discuss this quality measure."
}
]
},
{
"measureId": "401",
"value": null,
"nationalValue": "16.249384",
"stateValue": "17.405976",
"footnotes": [
{
"code": 9,
"footnote": "The number of residents or resident stays is too small to report. Call the facility to discuss this quality measure."
}
]
},
{
"measureId": "402",
"value": null,
"footnotes": null
},
{
"measureId": "404",
"value": null,
"nationalValue": "5.522367",
"stateValue": "6.091565",
"footnotes": [
{
"code": 9,
"footnote": "The number of residents or resident stays is too small to report. Call the facility to discuss this quality measure."
}
]
},
{
"measureId": "405",
"value": null,
"footnotes": null
},
{
"measureId": "406",
"value": null,
"nationalValue": "1.207893",
"stateValue": "0.745357",
"footnotes": [
{
"code": 9,
"footnote": "The number of residents or resident stays is too small to report. Call the facility to discuss this quality measure."
}
]
},
{
"measureId": "407",
"value": null,
"nationalValue": "1.837318",
"stateValue": "1.456015",
"footnotes": [
{
"code": 9,
"footnote": "The number of residents or resident stays is too small to report. Call the facility to discuss this quality measure."
}
]
},
{
"measureId": "408",
"value": null,
"nationalValue": "10.268919",
"stateValue": "17.406232",
"footnotes": [
{
"code": 9,
"footnote": "The number of residents or resident stays is too small to report. Call the facility to discuss this quality measure."
}
]
},
{
"measureId": "409",
"value": null,
"nationalValue": "0.134533",
"stateValue": "0.207709",
"footnotes": [
{
"code": 9,
"footnote": "The number of residents or resident stays is too small to report. Call the facility to discuss this quality measure."
}
]
},
{
"measureId": "410",
"value": null,
"nationalValue": "3.278640",
"stateValue": "2.969679",
"footnotes": [
{
"code": 9,
"footnote": "The number of residents or resident stays is too small to report. Call the facility to discuss this quality measure."
}
]
},
{
"measureId": "415",
"value": null,
"nationalValue": "93.393543",
"stateValue": "91.554190",
"footnotes": [
{
"code": 9,
"footnote": "The number of residents or resident stays is too small to report. Call the facility to discuss this quality measure."
}
]
},
{
"measureId": "419",
"value": null,
"nationalValue": "14.528996",
"stateValue": "12.643704",
"footnotes": [
{
"code": 9,
"footnote": "The number of residents or resident stays is too small to report. Call the facility to discuss this quality measure."
}
]
},
{
"measureId": "424",
"value": null,
"footnotes": null
},
{
"measureId": "430",
"value": 97.834733,
"nationalValue": "81.658696",
"stateValue": "76.682664",
"footnotes": null
},
{
"measureId": "434",
"value": 0.572738,
"nationalValue": "1.639003",
"stateValue": "1.283057",
"footnotes": null
},
{
"measureId": "451",
"value": null,
"nationalValue": "19.433649",
"stateValue": "18.360323",
"footnotes": [
{
"code": 9,
"footnote": "The number of residents or resident stays is too small to report. Call the facility to discuss this quality measure."
}
]
},
{
"measureId": "452",
"value": null,
"nationalValue": "19.863853",
"stateValue": "13.660988",
"footnotes": [
{
"code": 9,
"footnote": "The number of residents or resident stays is too small to report. Call the facility to discuss this quality measure."
}
]
},
{
"measureId": "453",
"value": null,
"footnotes": null
},
{
"measureId": "454",
"value": null,
"nationalValue": "95.259200",
"stateValue": "95.703208",
"footnotes": [
{
"code": 9,
"footnote": "The number of residents or resident stays is too small to report. Call the facility to discuss this quality measure."
}
]
},
{
"measureId": "472",
"value": 96.095076,
"nationalValue": "78.988659",
"stateValue": "78.981805",
"footnotes": null
},
{
"measureId": "476",
"value": null,
"footnotes": null
},
{
"measureId": "479",
"value": null,
"nationalValue": "5.405217",
"stateValue": "7.364682",
"footnotes": [
{
"code": 9,
"footnote": "The number of residents or resident stays is too small to report. Call the facility to discuss this quality measure."
}
]
},
{
"measureId": "480",
"value": null,
"nationalValue": "20.688110",
"stateValue": "21.965078",
"footnotes": [
{
"code": 9,
"footnote": "The number of residents or resident stays is too small to report. Call the facility to discuss this quality measure."
}
]
},
{
"measureId": "S_001_01_DENOMINATOR",
"value": null,
"nationalValue": null,
"footnotes": null,
"nationalValueFootnotes": null
},
{
"measureId": "S_001_01_NUMERATOR",
"value": null,
"nationalValue": null,
"footnotes": null,
"nationalValueFootnotes": null
},
{
"measureId": "S_001_03_OBS_RATE",
"value": null,
"nationalValue": null,
"footnotes": null,
"nationalValueFootnotes": null
},
{
"measureId": "S_002_01_DENOMINATOR",
"value": null,
"nationalValue": null,
"footnotes": null,
"nationalValueFootnotes": null
},
{
"measureId": "S_002_01_NUMERATOR",
"value": null,
"nationalValue": null,
"footnotes": null,
"nationalValueFootnotes": null
},
{
"measureId": "S_002_01_ADJ_RATE",
"value": null,
"nationalValue": null,
"footnotes": null,
"nationalValueFootnotes": null
},
{
"measureId": "S_004_01_PPR_PD_OBS",
"value": "6.63",
"nationalValue": null,
"footnotes": null,
"nationalValueFootnotes": null
},
{
"measureId": "S_004_01_PPR_PD_OBS_READM",
"value": "80",
"nationalValue": null,
"footnotes": null,
"nationalValueFootnotes": null
},
{
"measureId": "S_004_01_PPR_PD_RSRR",
"value": "8.77",
"nationalValue": "10.51",
"footnotes": null,
"nationalValueFootnotes": null
},
{
"measureId": "S_004_01_PPR_PD_RSRR_2_5",
"value": "7.22",
"nationalValue": null,
"footnotes": null,
"nationalValueFootnotes": null
},
{
"measureId": "S_004_01_PPR_PD_RSRR_97_5",
"value": "10.38",
"nationalValue": null,
"footnotes": null,
"nationalValueFootnotes": null
},
{
"measureId": "S_004_01_PPR_PD_VOLUME",
"value": "1207",
"nationalValue": null,
"footnotes": null,
"nationalValueFootnotes": null
},
{
"measureId": "S_005_01_DTC_NUMBER",
"value": null,
"nationalValue": null,
"footnotes": null,
"nationalValueFootnotes": null
},
{
"measureId": "S_005_01_DTC_OBS_RATE",
"value": null,
"nationalValue": null,
"footnotes": null,
"nationalValueFootnotes": null
},
{
"measureId": "S_005_02_DTC_RS_RATE",
"value": "68.45",
"nationalValue": "49.90",
"footnotes": null,
"nationalValueFootnotes": null
},
{
"measureId": "S_005_01_DTC_RS_RATE_2_5",
"value": null,
"nationalValue": null,
"footnotes": null,
"nationalValueFootnotes": null
},
{
"measureId": "S_005_01_DTC_RS_RATE_97_5",
"value": null,
"nationalValue": null,
"footnotes": null,
"nationalValueFootnotes": null
},
{
"measureId": "S_005_01_DTC_VOLUME",
"value": null,
"nationalValue": null,
"footnotes": null,
"nationalValueFootnotes": null
},
{
"measureId": "S_006_01_MSPB_NUMB",
"value": "1258",
"nationalValue": null,
"footnotes": null,
"nationalValueFootnotes": null
},
{
"measureId": "S_006_01_MSPB_SCORE",
"value": "1.34",
"nationalValue": "1.03",
"footnotes": null,
"nationalValueFootnotes": null
},
{
"measureId": "S_007_02_OBS_RATE",
"value": "100.0",
"nationalValue": "95.1",
"footnotes": null,
"nationalValueFootnotes": null
},
{
"measureId": "S_013_01_DENOMINATOR",
"value": null,
"nationalValue": null,
"footnotes": null,
"nationalValueFootnotes": null
},
{
"measureId": "S_013_01_NUMERATOR",
"value": null,
"nationalValue": null,
"footnotes": null,
"nationalValueFootnotes": null
},
{
"measureId": "S_013_02_OBS_RATE",
"value": "0.8",
"nationalValue": "0.8",
"footnotes": null,
"nationalValueFootnotes": null
},
{
"measureId": "S_038_02_ADJ_RATE",
"value": "0.1",
"nationalValue": "2.4",
"footnotes": null,
"nationalValueFootnotes": null
},
{
"measureId": "S_039_01_HAI_RS_RATE",
"value": "8.53",
"nationalValue": "7.05",
"footnotes": null,
"nationalValueFootnotes": null
},
{
"measureId": "S_041_01_OBS_RATE",
"value": "89.2",
"nationalValue": "45.0",
"footnotes": null,
"nationalValueFootnotes": null
},
{
"measureId": "S_042_01_OBS_RATE",
"value": "88.18",
"nationalValue": "54.90",
"footnotes": null,
"nationalValueFootnotes": null
},
{
"measureId": "S_024_05_OBS_RATE",
"value": "91.2",
"nationalValue": "52.7",
"footnotes": null,
"nationalValueFootnotes": null
},
{
"measureId": "S_025_05_OBS_RATE",
"value": "89.9",
"nationalValue": "50.0",
"footnotes": null,
"nationalValueFootnotes": null
},
{
"measureId": "S_040_02_OBS_RATE",
"value": "0.0",
"nationalValue": "10.0",
"footnotes": null,
"nationalValueFootnotes": null
}
],
"infectionControlInspection": [
{
"measureId": "numberOfCitationsFromInfectionControlInspections",
"value": null,
"startDate": "2024-07-01",
"endDate": "2025-06-30"
}
],
"covidVaccinationRates": {
"RESIDENT_BOOSTER": {
"measureId": "RESIDENT_BOOSTER",
"value": "74.5",
"stateValue": "43.2",
"nationalValue": "35.2",
"valueDate": "2025-07-06"
},
"STAFF_BOOSTER": {
"measureId": "STAFF_BOOSTER",
"value": "0.0",
"stateValue": "9.6",
"nationalValue": "7.4",
"valueDate": "2025-07-06"
}
}
}

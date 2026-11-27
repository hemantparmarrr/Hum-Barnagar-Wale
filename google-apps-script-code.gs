/**
 * @file Code.gs
 * Hum Barnagar Wale (हम बड़नगर वाले) - Google Sheets & Excel Integration
 * सामाजिक संस्था बड़नगर - नागरिक एवं रक्तदाता सूची ऑटो-सिंक वेबहुक
 * 
 * ============================================================
 * उपयोग निर्देश (SETUP INSTRUCTIONS):
 * ============================================================
 * 1. Google Drive में एक नई Google Sheet बनाएं।
 *    नाम दें: 'Hum Barnagar Wale - Citizen & Blood Donors'
 * 
 * 2. शीर्ष मेनू में जाएं: Extensions (एक्सटेंशन) -> Apps Script
 * 
 * 3. Apps Script एडिटर में जो कोड पहले से हो, उसे हटाकर यह पूरा कोड पेस्ट करें।
 * 
 * 4. ऊपर दाएँ कोने में 'Deploy' (डिप्लॉय) बटन दबाएं -> 'New deployment' चुनें।
 * 
 * 5. गियर (Settings) आइकन पर क्लिक करके 'Web app' चुनें।
 *    - Description: 'Hum Barnagar Wale Citizen & Blood Donor Webhook'
 *    - Execute as: 'Me' (मेरी ईमेल आईडी)
 *    - Who has access: 'Anyone' (अत्यंत महत्वपूर्ण: Anyone ही चुनें)
 * 
 * 6. 'Deploy' पर क्लिक करें और परमिशन स्वीकार करें (Review permissions -> Advanced -> Go to ... -> Allow).
 * 
 * 7. प्राप्त 'Web app URL' (जिसके अंत में /exec होता है) को कॉपी करें
 *    और ऐप के Admin Portal -> 'गूगल शीट सिंक्रनाइज़ेशन' में पेस्ट करके सहेजें!
 * 
 * यह वेबहुक अपने आप दो अलग-अलग शीट्स (Tabs) का प्रबंधन करेगा:
 *  - 1. नागरिक_पंजीकरण (नागरिकों का साइन-अप डेटा)
 *  - 2. रक्तदाता_सूची (रक्त समूह अनुसार रक्तदाताओं का डेटा)
 * ============================================================
 */

function doPost(e) {
  var lock = LockService.getScriptLock();
  // 10 सेकंड तक समवर्ती अनुरोधों (concurrent requests) हेतु प्रतीक्षा करें
  lock.tryLock(10000);
  
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    
    // पोस्ट डेटा को पार्स करें
    var data = {};
    if (e && e.postData && e.postData.contents) {
      try {
        data = JSON.parse(e.postData.contents);
      } catch (err) {
        data = e.parameter || {};
      }
    } else if (e && e.parameter) {
      data = e.parameter;
    }
    
    // दिनांक व समय (भारतीय मानक समय - IST)
    var timestamp = new Date();
    var formattedDate = Utilities.formatDate(timestamp, 'Asia/Kolkata', 'dd-MM-yyyy HH:mm:ss');
    
    // जांचें कि यह रक्तदाता पंजीकरण है या सामान्य नागरिक पंजीकरण
    var isBloodDonor = data.entryType === 'BLOOD_DONOR' || 
                       data.type === 'BLOOD_DONOR' || 
                       (data.source && data.source.indexOf('रक्तदाता') !== -1);
                       
    var sheetName = isBloodDonor ? 'रक्तदाता_सूची' : 'नागरिक_पंजीकरण';
    var sheet = ss.getSheetByName(sheetName);
    
    if (!sheet) {
      // यदि पहली बार चल रहा है और डिफॉल्ट 'Sheet1' नाम की खाली शीट है तो उसका नाम बदलें
      var activeSheet = ss.getActiveSheet();
      if (ss.getSheets().length === 1 && activeSheet.getLastRow() === 0) {
        sheet = activeSheet;
        sheet.setName(sheetName);
      } else {
        sheet = ss.insertSheet(sheetName);
      }
    }
    
    var lastRow = 0;
    
    if (isBloodDonor) {
      // ----------------------------------------------------
      // रक्तदाता सूची (Blood Donors Sheet)
      // ----------------------------------------------------
      if (sheet.getLastRow() === 0) {
        sheet.appendRow([
          'पंजीकरण दिनांक व समय (Timestamp)',
          'रक्त समूह (Blood Group)',
          'रक्तदाता का पूरा नाम (Full Name)',
          'मोबाइल नंबर (Mobile)',
          'वार्ड / मोहल्ला / पता (Address / Locality)',
          'उपलब्धता स्थिति (Availability)',
          'सार्वजनिक संपर्क सहमति (Consent)',
          'रक्तदान संख्या (Donations)',
          'रक्तदाता आईडी (Donor ID)',
          'पंजीकरण स्रोत (Source)'
        ]);
        
        // लाल/क्रिमसन व सफेद हेडर (#b91c1c)
        var bHeaderRange = sheet.getRange(1, 1, 1, 10);
        bHeaderRange.setBackground('#b91c1c');
        bHeaderRange.setFontColor('#ffffff');
        bHeaderRange.setFontWeight('bold');
        bHeaderRange.setHorizontalAlignment('center');
        bHeaderRange.setVerticalAlignment('middle');
        sheet.setRowHeight(1, 35);
        sheet.setFrozenRows(1);
      }
      
      var donorName = data.fullName || data.name || 'रक्तदाता नागरिक';
      var rawMobile = (data.mobile || '').toString().trim();
      var mobile = rawMobile ? "'" + rawMobile : '-';
      var bloodGroup = data.bloodGroup || 'O+';
      var address = data.wardLocality || data.ward || 'बड़नगर';
      var availability = (data.isAvailable !== false) ? 'हाँ / उपलब्ध (Available)' : 'अनुपलब्ध';
      var consent = (data.consentPublicContact !== false) ? 'स्वीकृत (सार्वजनिक संपर्क)' : 'केवल आपातकालीन';
      var donationCount = data.donationCount || 1;
      var donorId = data.id || ('bd-' + timestamp.getTime());
      var source = data.source || 'Hum Barnagar Wale Blood Portal';
      
      sheet.appendRow([
        formattedDate,
        bloodGroup,
        donorName,
        mobile,
        address,
        availability,
        consent,
        donationCount,
        donorId,
        source
      ]);
      
      lastRow = sheet.getLastRow();
      sheet.getRange(lastRow, 1, 1, 10).setVerticalAlignment('middle');
      
      return ContentService.createTextOutput(JSON.stringify({
        status: 'success',
        message: 'रक्तदाता का विवरण सफलतापूर्वक गूगल शीट (रक्तदाता_सूची) में सुरक्षित कर लिया गया है।',
        sheet: 'रक्तदाता_सूची',
        rowNumber: lastRow,
        timestamp: formattedDate,
        donorName: donorName,
        bloodGroup: bloodGroup
      })).setMimeType(ContentService.MimeType.JSON);
      
    } else {
      // ----------------------------------------------------
      // नागरिक पंजीकरण (Citizen Registrations Sheet)
      // ----------------------------------------------------
      if (sheet.getLastRow() === 0) {
        sheet.appendRow([
          'पंजीकरण दिनांक व समय (Timestamp)',
          'नागरिक का पूरा नाम (Full Name)',
          'मोबाइल नंबर (Mobile)',
          'अपना पता / वार्ड / मोहल्ला (Address / Ward)',
          'रक्त समूह (Blood Group)',
          'ईमेल आईडी (Email)',
          'उपयोगकर्ता पहचान (User ID)',
          'पंजीकरण स्रोत (Source)',
          'स्थिति (Status)'
        ]);
        
        // गहरा नीला व सफेद हेडर (#1e3a8a)
        var cHeaderRange = sheet.getRange(1, 1, 1, 9);
        cHeaderRange.setBackground('#1e3a8a');
        cHeaderRange.setFontColor('#ffffff');
        cHeaderRange.setFontWeight('bold');
        cHeaderRange.setHorizontalAlignment('center');
        cHeaderRange.setVerticalAlignment('middle');
        sheet.setRowHeight(1, 35);
        sheet.setFrozenRows(1);
      }
      
      var fullName = data.fullName || data.name || 'नागरिक';
      var rawMobileCitizen = (data.mobile || '').toString().trim();
      var mobileCitizen = rawMobileCitizen ? "'" + rawMobileCitizen : '-';
      var wardLocality = data.wardLocality || data.ward || 'बड़नगर';
      var bloodGroupCitizen = data.bloodGroup || 'O+';
      var email = data.email || '-';
      var userId = data.id || data.userId || ('u-' + timestamp.getTime());
      var sourceCitizen = data.source || 'Hum Barnagar Wale App';
      var status = 'सत्यापित (Active)';
      
      sheet.appendRow([
        formattedDate,
        fullName,
        mobileCitizen,
        wardLocality,
        bloodGroupCitizen,
        email,
        userId,
        sourceCitizen,
        status
      ]);
      
      lastRow = sheet.getLastRow();
      sheet.getRange(lastRow, 1, 1, 9).setVerticalAlignment('middle');
      
      return ContentService.createTextOutput(JSON.stringify({
        status: 'success',
        message: 'नागरिक का डेटा सफलतापूर्वक गूगल शीट (नागरिक_पंजीकरण) में सुरक्षित कर लिया गया है।',
        sheet: 'नागरिक_पंजीकरण',
        rowNumber: lastRow,
        timestamp: formattedDate,
        citizen: fullName
      })).setMimeType(ContentService.MimeType.JSON);
    }
    
  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({
      status: 'error',
      message: error.toString()
    })).setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}

function doGet(e) {
  return ContentService.createTextOutput(JSON.stringify({
    status: 'online',
    app: 'Hum Barnagar Wale (हम बड़नगर वाले)',
    organization: 'बड़नगर वाले सामाजिक संस्था',
    service: 'Citizen & Blood Donors Google Sheet Sync Webhook',
    message: 'वेबहुक पूरी तरह सक्रिय है! यह नागरिक साइन-अप एवं रक्तदाता सूची दोनों को स्वचालित रूप से Google Sheets में दर्ज करता है।',
    checkedAt: new Date().toISOString()
  })).setMimeType(ContentService.MimeType.JSON);
}

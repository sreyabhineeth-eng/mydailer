import fs from 'fs';
import path from 'path';

const packageDir = path.join('android', 'app', 'src', 'main', 'java', 'com', 'sreyabhineeth', 'mydialer');
fs.mkdirSync(packageDir, { recursive: true });

// 1. Copy native Java classes
for (const fileName of ['MyInCallService.java', 'NativeDialerPlugin.java']) {
  const src = path.join('android-native', fileName);
  const dest = path.join(packageDir, fileName);
  fs.copyFileSync(src, dest);
  console.log(`Copied ${fileName}`);
}

// 2. Write MainActivity.java registering NativeDialerPlugin
const mainActivityPath = path.join(packageDir, 'MainActivity.java');
const mainActivitySource = `package com.sreyabhineeth.mydialer;

import android.os.Build;
import android.os.Bundle;
import android.view.WindowManager;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(NativeDialerPlugin.class);
        super.onCreate(savedInstanceState);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
            setShowWhenLocked(true);
            setTurnScreenOn(true);
        } else {
            getWindow().addFlags(
                WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED |
                WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON
            );
        }
    }
}
`;
fs.writeFileSync(mainActivityPath, mainActivitySource, 'utf8');
console.log('Updated MainActivity.java');

// 3. Patch AndroidManifest.xml for ROLE_DIALER + InCallService + Permissions
const manifestPath = path.join('android', 'app', 'src', 'main', 'AndroidManifest.xml');
let xml = fs.readFileSync(manifestPath, 'utf8');

const permissions = [
  'android.permission.READ_CONTACTS',
  'android.permission.CALL_PHONE',
  'android.permission.READ_PHONE_STATE',
  'android.permission.MANAGE_OWN_CALLS',
  'android.permission.MODIFY_AUDIO_SETTINGS',
  'android.permission.RECORD_AUDIO',
  'android.permission.VIBRATE',
  'android.permission.POST_NOTIFICATIONS',
];

for (const perm of permissions) {
  if (!xml.includes(`android:name="${perm}"`)) {
    xml = xml.replace(
      '<application',
      `    <uses-permission android:name="${perm}" />\n\n    <application`
    );
  }
}

// Ensure MainActivity has showWhenLocked / turnScreenOn / singleTask
if (!xml.includes('android:showWhenLocked')) {
  xml = xml.replace(
    'android:launchMode="singleTask"',
    'android:launchMode="singleTask"\n            android:showWhenLocked="true"\n            android:turnScreenOn="true"'
  );
  if (!xml.includes('android:showWhenLocked')) {
    xml = xml.replace(
      'android:name=".MainActivity"',
      'android:name=".MainActivity"\n            android:launchMode="singleTask"\n            android:showWhenLocked="true"\n            android:turnScreenOn="true"'
    );
  }
}

// Add ACTION_DIAL and VIEW tel: intent filters required for ROLE_DIALER
if (!xml.includes('android.intent.action.DIAL')) {
  const dialFilters = `
            <intent-filter>
                <action android:name="android.intent.action.DIAL" />
                <category android:name="android.intent.category.DEFAULT" />
            </intent-filter>

            <intent-filter>
                <action android:name="android.intent.action.DIAL" />
                <category android:name="android.intent.category.DEFAULT" />
                <data android:scheme="tel" />
            </intent-filter>

            <intent-filter>
                <action android:name="android.intent.action.VIEW" />
                <action android:name="android.intent.action.DIAL" />
                <category android:name="android.intent.category.DEFAULT" />
                <category android:name="android.intent.category.BROWSABLE" />
                <data android:scheme="tel" />
            </intent-filter>
        </activity>`;
  xml = xml.replace('</activity>', dialFilters);
}

// Register MyInCallService required for Default Phone App UI replacement
if (!xml.includes('.MyInCallService')) {
  const serviceXml = `
        <service
            android:name=".MyInCallService"
            android:permission="android.permission.BIND_INCALL_SERVICE"
            android:exported="true">
            <meta-data
                android:name="android.telecom.IN_CALL_SERVICE_UI"
                android:value="true" />
            <intent-filter>
                <action android:name="android.telecom.InCallService" />
            </intent-filter>
        </service>
    </application>`;
  xml = xml.replace('</application>', serviceXml);
}

fs.writeFileSync(manifestPath, xml, 'utf8');
console.log('Patched AndroidManifest.xml with ROLE_DIALER & MyInCallService');

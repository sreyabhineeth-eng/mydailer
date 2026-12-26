package com.sreyabhineeth.mydialer;

import android.Manifest;
import android.app.role.RoleManager;
import android.content.ContentResolver;
import android.content.Context;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.ContactsContract;
import android.telecom.Call;
import android.telecom.TelecomManager;
import android.telecom.VideoProfile;
import android.text.TextUtils;
import android.util.Log;

import androidx.activity.result.ActivityResult;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import java.util.HashSet;
import java.util.Set;

/**
 * Capacitor plugin bridging My Dialer's React UI to Android's native
 * RoleManager, TelecomManager, ContactsContract, and InCallService.
 */
@CapacitorPlugin(
    name = "NativeDialer",
    permissions = {
        @Permission(strings = { Manifest.permission.READ_CONTACTS }, alias = "contacts"),
        @Permission(strings = { Manifest.permission.CALL_PHONE }, alias = "phone")
    }
)
public class NativeDialerPlugin extends Plugin {
    private static final String TAG = "NativeDialerPlugin";
    private static volatile NativeDialerPlugin instance;
    private static final Handler mainHandler = new Handler(Looper.getMainLooper());

    @Override
    public void load() {
        super.load();
        instance = this;
        // If a call is already active when WebView boots, push its state
        Call call = MyInCallService.getCurrentCall();
        if (call != null) {
            notifyCallStateChanged(call, MyInCallService.getInstance());
        }
    }

    @Override
    protected void handleOnDestroy() {
        super.handleOnDestroy();
        if (instance == this) {
            instance = null;
        }
    }

    @Override
    protected void handleOnResume() {
        super.handleOnResume();
        Call call = MyInCallService.getCurrentCall();
        if (call != null) {
            notifyCallStateChanged(call, MyInCallService.getInstance());
        }
        JSObject roleEvent = new JSObject();
        roleEvent.put("isDefault", checkIsDefaultDialer());
        notifyListeners("defaultDialerChanged", roleEvent);
    }

    private boolean checkIsDefaultDialer() {
        Context ctx = getContext();
        if (ctx == null) return false;
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                RoleManager roleManager = ctx.getSystemService(RoleManager.class);
                if (roleManager != null) {
                    return roleManager.isRoleHeld(RoleManager.ROLE_DIALER);
                }
            }
            TelecomManager telecom = (TelecomManager) ctx.getSystemService(Context.TELECOM_SERVICE);
            if (telecom != null) {
                String defaultPkg = telecom.getDefaultDialerPackage();
                return ctx.getPackageName().equals(defaultPkg);
            }
        } catch (Exception e) {
            Log.w(TAG, "checkIsDefaultDialer failed", e);
        }
        return false;
    }

    @PluginMethod
    public void isDefaultDialer(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("isDefault", checkIsDefaultDialer());
        call.resolve(ret);
    }

    @PluginMethod
    public void requestDefaultDialer(PluginCall call) {
        Context ctx = getContext();
        if (ctx == null) {
            call.reject("Context unavailable");
            return;
        }
        if (checkIsDefaultDialer()) {
            JSObject ret = new JSObject();
            ret.put("isDefault", true);
            call.resolve(ret);
            return;
        }
        try {
            Intent intent = null;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                RoleManager roleManager = ctx.getSystemService(RoleManager.class);
                if (roleManager != null && roleManager.isRoleAvailable(RoleManager.ROLE_DIALER)) {
                    intent = roleManager.createRequestRoleIntent(RoleManager.ROLE_DIALER);
                }
            }
            if (intent == null) {
                intent = new Intent(TelecomManager.ACTION_CHANGE_DEFAULT_DIALER);
                intent.putExtra(TelecomManager.EXTRA_CHANGE_DEFAULT_DIALER_PACKAGE_NAME, ctx.getPackageName());
            }
            startActivityForResult(call, intent, "handleDefaultDialerResult");
        } catch (Exception e) {
            Log.w(TAG, "requestDefaultDialer failed", e);
            call.reject("Could not open default dialer prompt: " + e.getMessage());
        }
    }

    @ActivityCallback
    private void handleDefaultDialerResult(PluginCall call, ActivityResult result) {
        if (call == null) return;
        JSObject ret = new JSObject();
        ret.put("isDefault", checkIsDefaultDialer());
        call.resolve(ret);
    }

    @PluginMethod
    public void getContacts(PluginCall call) {
        if (getPermissionState("contacts") != PermissionState.GRANTED) {
            requestPermissionForAlias("contacts", call, "contactsPermissionCallback");
            return;
        }
        loadContactsInternal(call);
    }

    @PermissionCallback
    private void contactsPermissionCallback(PluginCall call) {
        if (getPermissionState("contacts") == PermissionState.GRANTED) {
            loadContactsInternal(call);
        } else {
            call.reject("Contacts permission denied");
        }
    }

    private void loadContactsInternal(PluginCall call) {
        Context ctx = getContext();
        if (ctx == null) {
            call.reject("Context unavailable");
            return;
        }
        new Thread(() -> {
            JSArray list = new JSArray();
            Set<String> seen = new HashSet<>();
            Cursor cursor = null;
            try {
                ContentResolver resolver = ctx.getContentResolver();
                String[] projection = new String[] {
                    ContactsContract.CommonDataKinds.Phone._ID,
                    ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME,
                    ContactsContract.CommonDataKinds.Phone.NUMBER
                };
                cursor = resolver.query(
                    ContactsContract.CommonDataKinds.Phone.CONTENT_URI,
                    projection,
                    null,
                    null,
                    ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME + " ASC"
                );
                if (cursor != null) {
                    int idCol = cursor.getColumnIndex(ContactsContract.CommonDataKinds.Phone._ID);
                    int nameCol = cursor.getColumnIndex(ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME);
                    int numCol = cursor.getColumnIndex(ContactsContract.CommonDataKinds.Phone.NUMBER);
                    while (cursor.moveToNext()) {
                        String rawNum = numCol >= 0 ? cursor.getString(numCol) : "";
                        if (TextUtils.isEmpty(rawNum)) continue;
                        String digits = rawNum.replaceAll("[^0-9+*#]", "");
                        if (digits.isEmpty() || seen.contains(digits)) continue;
                        seen.add(digits);

                        String id = idCol >= 0 ? cursor.getString(idCol) : digits;
                        String name = nameCol >= 0 ? cursor.getString(nameCol) : rawNum;

                        JSObject obj = new JSObject();
                        obj.put("id", "android-" + id);
                        obj.put("name", TextUtils.isEmpty(name) ? rawNum : name.trim());
                        obj.put("phone", rawNum.trim());
                        obj.put("role", "Phone Contact");
                        obj.put("location", "Device");
                        obj.put("email", "—");
                        obj.put("isUserSaved", false);
                        list.put(obj);
                    }
                }
                JSObject ret = new JSObject();
                ret.put("contacts", list);
                call.resolve(ret);
            } catch (Exception e) {
                Log.w(TAG, "loadContactsInternal failed", e);
                call.reject("Failed to read contacts: " + e.getMessage());
            } finally {
                if (cursor != null) cursor.close();
            }
        }).start();
    }

    @PluginMethod
    public void placeCall(PluginCall call) {
        String number = call.getString("number", "");
        if (TextUtils.isEmpty(number)) {
            call.reject("Phone number is required");
            return;
        }
        if (getPermissionState("phone") != PermissionState.GRANTED) {
            requestPermissionForAlias("phone", call, "phonePermissionCallback");
            return;
        }
        placeCallInternal(call, number);
    }

    @PermissionCallback
    private void phonePermissionCallback(PluginCall call) {
        if (getPermissionState("phone") == PermissionState.GRANTED) {
            placeCallInternal(call, call.getString("number", ""));
        } else {
            call.reject("Phone permission denied");
        }
    }

    private void placeCallInternal(PluginCall call, String rawNumber) {
        Context ctx = getContext();
        if (ctx == null) {
            call.reject("Context unavailable");
            return;
        }
        String sanitized = rawNumber.replaceAll("[^0-9+*#]", "");
        if (sanitized.isEmpty()) {
            call.reject("Invalid phone number");
            return;
        }
        try {
            Uri uri = Uri.fromParts("tel", sanitized, null);
            if (checkIsDefaultDialer()) {
                TelecomManager telecom = (TelecomManager) ctx.getSystemService(Context.TELECOM_SERVICE);
                if (telecom != null) {
                    telecom.placeCall(uri, new Bundle());
                    JSObject ret = new JSObject();
                    ret.put("placed", true);
                    ret.put("usedInCallService", true);
                    call.resolve(ret);
                    return;
                }
            }
            // Fallback direct call using ACTION_CALL
            Intent callIntent = new Intent(Intent.ACTION_CALL, uri);
            callIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            ctx.startActivity(callIntent);
            JSObject ret = new JSObject();
            ret.put("placed", true);
            ret.put("usedInCallService", false);
            call.resolve(ret);
        } catch (SecurityException se) {
            call.reject("Missing CALL_PHONE permission");
        } catch (Exception e) {
            Log.w(TAG, "placeCallInternal failed", e);
            call.reject("Failed to place call: " + e.getMessage());
        }
    }

    @PluginMethod
    public void getActiveCall(PluginCall call) {
        Call active = MyInCallService.getCurrentCall();
        JSObject ret = new JSObject();
        if (active == null) {
            ret.put("hasCall", false);
            call.resolve(ret);
            return;
        }
        ret.put("hasCall", true);
        ret.put("call", buildCallPayload(active, MyInCallService.getInstance()));
        call.resolve(ret);
    }

    @PluginMethod
    public void answerCall(PluginCall call) {
        Call active = MyInCallService.getCurrentCall();
        if (active == null) {
            call.reject("No active call");
            return;
        }
        try {
            active.answer(VideoProfile.STATE_AUDIO_ONLY);
            call.resolve();
        } catch (Exception e) {
            call.reject("Failed to answer: " + e.getMessage());
        }
    }

    @PluginMethod
    public void endCall(PluginCall call) {
        Call active = MyInCallService.getCurrentCall();
        if (active == null) {
            call.resolve();
            return;
        }
        try {
            if (active.getState() == Call.STATE_RINGING) {
                active.reject(false, null);
            } else {
                active.disconnect();
            }
            call.resolve();
        } catch (Exception e) {
            call.reject("Failed to end call: " + e.getMessage());
        }
    }

    @PluginMethod
    public void setMuted(PluginCall call) {
        boolean muted = Boolean.TRUE.equals(call.getBoolean("muted", false));
        MyInCallService service = MyInCallService.getInstance();
        if (service != null) {
            service.setMicMuted(muted);
        }
        call.resolve();
    }

    @PluginMethod
    public void setSpeaker(PluginCall call) {
        boolean enabled = Boolean.TRUE.equals(call.getBoolean("enabled", false));
        MyInCallService service = MyInCallService.getInstance();
        if (service != null) {
            service.setSpeakerEnabled(enabled);
        }
        call.resolve();
    }

    @PluginMethod
    public void setHold(PluginCall call) {
        boolean hold = Boolean.TRUE.equals(call.getBoolean("hold", false));
        Call active = MyInCallService.getCurrentCall();
        if (active != null) {
            try {
                if (hold) active.hold();
                else active.unhold();
            } catch (Exception e) {
                Log.w(TAG, "setHold failed", e);
            }
        }
        call.resolve();
    }

    @PluginMethod
    public void sendDtmf(PluginCall call) {
        String digit = call.getString("digit", "");
        Call active = MyInCallService.getCurrentCall();
        if (active != null && !TextUtils.isEmpty(digit)) {
            char ch = digit.charAt(0);
            try {
                active.playDtmfTone(ch);
                mainHandler.postDelayed(() -> {
                    try {
                        active.stopDtmfTone();
                    } catch (Exception ignored) {
                    }
                }, 160);
            } catch (Exception e) {
                Log.w(TAG, "sendDtmf failed", e);
            }
        }
        call.resolve();
    }

    private static String mapCallState(int state) {
        switch (state) {
            case Call.STATE_RINGING:
                return "ringing";
            case Call.STATE_DIALING:
            case Call.STATE_CONNECTING:
                return "dialing";
            case Call.STATE_ACTIVE:
                return "active";
            case Call.STATE_HOLDING:
                return "holding";
            case Call.STATE_DISCONNECTED:
            case Call.STATE_DISCONNECTING:
                return "disconnected";
            default:
                return "dialing";
        }
    }

    private static String resolveContactName(Context ctx, String number) {
        if (ctx == null || TextUtils.isEmpty(number)) return number;
        Cursor cursor = null;
        try {
            Uri uri = Uri.withAppendedPath(ContactsContract.PhoneLookup.CONTENT_FILTER_URI, Uri.encode(number));
            cursor = ctx.getContentResolver().query(
                uri,
                new String[] { ContactsContract.PhoneLookup.DISPLAY_NAME },
                null,
                null,
                null
            );
            if (cursor != null && cursor.moveToFirst()) {
                String name = cursor.getString(0);
                if (!TextUtils.isEmpty(name)) return name;
            }
        } catch (Exception ignored) {
        } finally {
            if (cursor != null) cursor.close();
        }
        return number;
    }

    private static JSObject buildCallPayload(Call call, MyInCallService service) {
        JSObject obj = new JSObject();
        String stateStr = mapCallState(call.getState());
        String number = "";
        long connectTimeMs = 0L;
        Call.Details details = call.getDetails();
        if (details != null) {
            if (details.getHandle() != null) {
                number = details.getHandle().getSchemeSpecificPart();
            }
            connectTimeMs = details.getConnectTimeMillis();
        }
        if (number == null) number = "";
        Context ctx = service != null ? service : (instance != null ? instance.getContext() : null);
        String name = resolveContactName(ctx, number);

        obj.put("state", stateStr);
        obj.put("number", number);
        obj.put("name", TextUtils.isEmpty(name) ? (number.isEmpty() ? "Unknown" : number) : name);
        obj.put("connectTimeMs", connectTimeMs);
        obj.put("muted", service != null && service.isMicMuted());
        obj.put("speaker", service != null && service.isSpeakerOn());
        obj.put("onHold", call.getState() == Call.STATE_HOLDING);
        return obj;
    }

    static void notifyCallStateChanged(Call call, MyInCallService service) {
        NativeDialerPlugin plugin = instance;
        if (plugin == null || call == null) return;
        JSObject payload = buildCallPayload(call, service);
        mainHandler.post(() -> plugin.notifyListeners("callStateChanged", payload));
    }

    static void notifyCallDisconnected() {
        NativeDialerPlugin plugin = instance;
        if (plugin == null) return;
        JSObject payload = new JSObject();
        payload.put("state", "disconnected");
        mainHandler.post(() -> plugin.notifyListeners("callStateChanged", payload));
    }
}

package com.sreyabhineeth.mydialer;

import android.content.Intent;
import android.os.Build;
import android.telecom.Call;
import android.telecom.CallAudioState;
import android.telecom.InCallService;
import android.util.Log;

/**
 * Android InCallService that allows My Dialer to act as the device's
 * Default Phone App (ROLE_DIALER) and control real cellular calls directly
 * from the custom web UI.
 */
public class MyInCallService extends InCallService {
    private static final String TAG = "MyInCallService";
    private static volatile MyInCallService instance;
    private static volatile Call currentCall;

    private final Call.Callback callCallback = new Call.Callback() {
        @Override
        public void onStateChanged(Call call, int state) {
            super.onStateChanged(call, state);
            Log.d(TAG, "Call state changed: " + state);
            NativeDialerPlugin.notifyCallStateChanged(call, MyInCallService.this);
            if (state == Call.STATE_DISCONNECTED) {
                if (currentCall == call) {
                    currentCall = null;
                }
            }
        }

        @Override
        public void onDetailsChanged(Call call, Call.Details details) {
            super.onDetailsChanged(call, details);
            NativeDialerPlugin.notifyCallStateChanged(call, MyInCallService.this);
        }
    };

    public static MyInCallService getInstance() {
        return instance;
    }

    public static Call getCurrentCall() {
        return currentCall;
    }

    @Override
    public void onCreate() {
        super.onCreate();
        instance = this;
    }

    @Override
    public void onDestroy() {
        super.onDestroy();
        if (currentCall != null) {
            try {
                currentCall.unregisterCallback(callCallback);
            } catch (Exception ignored) {
            }
        }
        currentCall = null;
        if (instance == this) {
            instance = null;
        }
    }

    @Override
    public void onCallAdded(Call call) {
        super.onCallAdded(call);
        if (currentCall != null && currentCall != call) {
            try {
                currentCall.unregisterCallback(callCallback);
            } catch (Exception ignored) {
            }
        }
        currentCall = call;
        call.registerCallback(callCallback);

        // Bring My Dialer UI to foreground for incoming/outgoing calls
        try {
            Intent intent = new Intent(this, MainActivity.class);
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_REORDER_TO_FRONT);
            intent.putExtra("from_incall_service", true);
            startActivity(intent);
        } catch (Exception e) {
            Log.w(TAG, "Could not launch MainActivity from InCallService", e);
        }

        NativeDialerPlugin.notifyCallStateChanged(call, this);
    }

    @Override
    public void onCallRemoved(Call call) {
        super.onCallRemoved(call);
        try {
            call.unregisterCallback(callCallback);
        } catch (Exception ignored) {
        }
        if (currentCall == call) {
            currentCall = null;
        }
        NativeDialerPlugin.notifyCallDisconnected();
    }

    @Override
    public void onCallAudioStateChanged(CallAudioState audioState) {
        super.onCallAudioStateChanged(audioState);
        if (currentCall != null) {
            NativeDialerPlugin.notifyCallStateChanged(currentCall, this);
        }
    }

    public boolean setSpeakerEnabled(boolean enabled) {
        try {
            int route = enabled
                ? CallAudioState.ROUTE_SPEAKER
                : CallAudioState.ROUTE_WIRED_OR_EARPIECE;
            setAudioRoute(route);
            return true;
        } catch (Exception e) {
            Log.w(TAG, "setSpeakerEnabled failed", e);
            return false;
        }
    }

    public boolean setMicMuted(boolean muted) {
        try {
            setMuted(muted);
            return true;
        } catch (Exception e) {
            Log.w(TAG, "setMicMuted failed", e);
            return false;
        }
    }

    public boolean isSpeakerOn() {
        CallAudioState state = getCallAudioState();
        return state != null && state.getRoute() == CallAudioState.ROUTE_SPEAKER;
    }

    public boolean isMicMuted() {
        CallAudioState state = getCallAudioState();
        return state != null && state.isMuted();
    }
}

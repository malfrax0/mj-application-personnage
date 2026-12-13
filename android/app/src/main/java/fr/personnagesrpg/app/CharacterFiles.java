package fr.personnagesrpg.app;

import android.app.Activity;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.provider.OpenableColumns;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

@CapacitorPlugin(name = "CharacterFiles")
public class CharacterFiles extends Plugin {
    private Uri selected;
    private Uri pending;

    @PluginMethod
    public void open(PluginCall call) {
        Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        intent.setType("*/*");
        intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);
        if (!call.getBoolean("definition", false)) intent.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
        startActivityForResult(call, intent, "opened");
    }

    @ActivityCallback
    private void opened(PluginCall call, ActivityResult result) {
        if (call == null) return;
        if (result.getResultCode() != Activity.RESULT_OK || result.getData() == null) {
            call.resolve();
            return;
        }
        try {
            Uri uri = result.getData().getData();
            if (uri == null) throw new Exception("Fichier introuvable.");
            rememberPermission(result.getData(), uri);
            byte[] buffer = new byte[8192];
            ByteArrayOutputStream bytes = new ByteArrayOutputStream();
            try (InputStream input = getContext().getContentResolver().openInputStream(uri)) {
                if (input == null) throw new Exception("Impossible de lire ce fichier.");
                int count;
                while ((count = input.read(buffer)) != -1) {
                    if (bytes.size() + count > 10 * 1024 * 1024) throw new Exception("Fichier trop volumineux (10 Mo maximum).");
                    bytes.write(buffer, 0, count);
                }
            }
            if (!call.getBoolean("definition", false)) pending = uri;
            JSObject response = new JSObject();
            response.put("token", uri.toString());
            response.put("name", name(uri));
            response.put("content", new String(bytes.toByteArray(), StandardCharsets.UTF_8));
            call.resolve(response);
        } catch (Exception e) { call.reject("Impossible d'ouvrir le fichier : " + e.getMessage()); }
    }

    @PluginMethod
    public void activate(PluginCall call) {
        String token = call.getString("token");
        if (pending == null || !pending.toString().equals(token)) {
            call.reject("Fichier invalide.");
            return;
        }
        selected = pending;
        pending = null;
        call.resolve();
    }

    @PluginMethod
    public void clear(PluginCall call) {
        selected = null;
        pending = null;
        call.resolve();
    }

    @PluginMethod
    public void save(PluginCall call) {
        if (call.getString("content") == null) {
            call.reject("Contenu manquant.");
            return;
        }
        if (selected == null || call.getBoolean("saveAs", false)) {
            Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
            intent.addCategory(Intent.CATEGORY_OPENABLE);
            intent.setType("application/octet-stream");
            intent.putExtra(Intent.EXTRA_TITLE, "personnages.rpg_characters");
            intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);
            startActivityForResult(call, intent, "created");
        } else {
            write(call, selected);
        }
    }

    @ActivityCallback
    private void created(PluginCall call, ActivityResult result) {
        if (call == null) return;
        if (result.getResultCode() != Activity.RESULT_OK || result.getData() == null || result.getData().getData() == null) {
            call.resolve();
            return;
        }
        Uri uri = result.getData().getData();
        rememberPermission(result.getData(), uri);
        write(call, uri);
    }

    private void write(PluginCall call, Uri uri) {
        try (OutputStream output = getContext().getContentResolver().openOutputStream(uri, "wt")) {
            if (output == null) throw new Exception("Impossible d'écrire dans ce fichier.");
            output.write(call.getString("content").getBytes(StandardCharsets.UTF_8));
            output.flush();
            selected = uri;
            JSObject response = new JSObject();
            response.put("name", name(uri));
            call.resolve(response);
        } catch (Exception e) { call.reject("Impossible d'enregistrer : " + e.getMessage()); }
    }

    private void rememberPermission(Intent intent, Uri uri) {
        int flags = intent.getFlags() & (Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
        try { getContext().getContentResolver().takePersistableUriPermission(uri, flags); } catch (SecurityException ignored) {}
    }

    private String name(Uri uri) {
        try (Cursor cursor = getContext().getContentResolver().query(uri, new String[]{OpenableColumns.DISPLAY_NAME}, null, null, null)) {
            if (cursor != null && cursor.moveToFirst()) return cursor.getString(0);
        } catch (Exception ignored) {}
        return "personnages.rpg_characters";
    }
}

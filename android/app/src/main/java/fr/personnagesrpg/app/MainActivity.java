package fr.personnagesrpg.app;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(CharacterFiles.class);
        super.onCreate(savedInstanceState);
    }
}

package it.voragine.gioco;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Riaccende l'ascolto dopo un riavvio del telefono, un aggiornamento dell'app o se il sistema l'ha chiuso */
public class Riavvio extends BroadcastReceiver {
  @Override public void onReceive(Context c, Intent i) { Ascolto.avvia(c); }
}

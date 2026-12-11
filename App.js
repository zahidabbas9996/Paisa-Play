import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, TextInput, Alert, StyleSheet, ActivityIndicator } from 'react-native';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp, onSnapshot, runTransaction } from 'firebase/firestore';
import { auth, db } from './firebase';
import Withdraw from './Withdraw';
import { RewardedAd, RewardedAdEventType, TestIds, MobileAds } from 'react-native-google-mobile-ads';

export default function App() {
  const [user, setUser] = useState(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [points, setPoints] = useState(0);
  const [loading, setLoading] = useState(true);
  const [screen, setScreen] = useState('home');
  const [cooldown, setCooldown] = useState(0);
  const [adLoaded, setAdLoaded] = useState(false);
  const rewardEarned = useRef(false);
  const rewardedRef = useRef(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        const ref = doc(db, "users", u.uid);
        const snap = await getDoc(ref);
        if (!snap.exists()) await setDoc(ref, { email: u.email, points: 0, createdAt: serverTimestamp(), lastReward: 0 });
        onSnapshot(ref, (d) => { if (d.exists()) setPoints(d.data().points || 0); });
      }
      setLoading(false);
    });
    return unsub;
  }, []);

  useEffect(() => { if (cooldown > 0) { const t = setTimeout(() => setCooldown(cooldown - 1), 1000); return () => clearTimeout(t); } }, [cooldown]);

  useEffect(() => {
    let unsubLoaded, unsubEarned, unsubClosed;
    let isMounted = true;

    MobileAds().initialize().then(() => {
      if (!isMounted) return;
      const adUnitId = __DEV__ ? TestIds.REWARDED : 'ca-app-pub-6991108898769743/8732674478';
      const rewarded = RewardedAd.createForAdRequest(adUnitId, { keywords: ['earn money', 'games'] });
      rewardedRef.current = rewarded;

      unsubLoaded = rewarded.addAdEventListener(RewardedAdEventType.LOADED, () => setAdLoaded(true));
      unsubEarned = rewarded.addAdEventListener(RewardedAdEventType.EARNED_REWARD, () => { rewardEarned.current = true; });
      unsubClosed = rewarded.addAdEventListener(RewardedAdEventType.CLOSED, async () => {
        setAdLoaded(false);
        rewarded.load();
        if (rewardEarned.current && user) {
          rewardEarned.current = false;
          try {
            const ref = doc(db, "users", user.uid);
            await runTransaction(db, async (tx) => {
              const snap = await tx.get(ref);
              const data = snap.data();
              const last = data.lastReward || 0;
              if (Date.now() - last < 30000) throw "Cooldown";
              const newPoints = parseFloat(((data.points || 0) + 0.10).toFixed(2));
              tx.update(ref, { points: newPoints, lastReward: Date.now() });
            });
            setCooldown(30);
            Alert.alert("Mubarak!", "Poora Ad dekha, +0.10 Rs mil gaya!");
          } catch (e) { setCooldown(30); Alert.alert("Ruk jao", "30 sec baad dobara"); }
        } else {
          rewardEarned.current = false;
          Alert.alert("Ad Poora Nahi Dekha", "Poora Ad dekho ge to hi paisa milega");
        }
      });
      rewarded.load();
    });

    return () => {
      isMounted = false;
      if (unsubLoaded) unsubLoaded();
      if (unsubEarned) unsubEarned();
      if (unsubClosed) unsubClosed();
    };
  }, [user]);

  const login = async () => {
    try { await signInWithEmailAndPassword(auth, email, password); }
    catch (e) { try { await createUserWithEmailAndPassword(auth, email, password); } catch (err) { Alert.alert("Error", err.message); } }
  };

  const watchGoogleAd = () => {
    if (cooldown > 0) { Alert.alert("Ruk jao", cooldown + " sec baad"); return; }
    if (!adLoaded || !rewardedRef.current) { Alert.alert("Ruk jao", "Ad load ho raha hai, 5 sec baad try karo"); return; }
    rewardedRef.current.show();
  };

  if (loading) return <View style={s.center}><ActivityIndicator size="large" color="#22c55e" /></View>;
  if (!user) return (
    <View style={s.center}>
      <Text style={s.title}>💰 Paisa-Play</Text>
      <TextInput style={s.input} placeholder="Gmail" value={email} onChangeText={setEmail} autoCapitalize="none" />
      <TextInput style={s.input} placeholder="Password" value={password} onChangeText={setPassword} secureTextEntry />
      <TouchableOpacity style={s.btn} onPress={login}><Text style={s.btnText}>Login / Signup</Text></TouchableOpacity>
    </View>
  );

  if (screen === 'withdraw') return <Withdraw user={user} points={points} onBack={()=>setScreen('home')} />;

  return (
    <View style={s.center}>
      <Text style={s.title}>💰 Paisa-Play</Text>
      <Text style={{fontSize:18, marginBottom:5}}>{user.email}</Text>
      <Text style={{fontSize:22, fontWeight:'bold', marginBottom:30}}>Balance: {points.toFixed(2)} Rs</Text>
      <TouchableOpacity style={[s.bigBtn, {backgroundColor: cooldown>0 ? '#999' : '#22c55e'}]} onPress={watchGoogleAd}>
        <Text style={s.btnText}>{cooldown>0 ? `Wait ${cooldown}s` : adLoaded ? '▶ START - Ad Dekho +0.10 Rs' : 'Ad Load Ho Raha...'}</Text>
      </TouchableOpacity>
      <TouchableOpacity style={[s.bigBtn, {backgroundColor:'#2563eb'}]} onPress={()=>setScreen('withdraw')}>
        <Text style={s.btnText}>💸 WITHDRAW</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={()=>signOut(auth)}><Text style={{marginTop:30, color:'red'}}>Logout</Text></TouchableOpacity>
    </View>
  );
}

const s = StyleSheet.create({
  center:{flex:1, justifyContent:'center', alignItems:'center', padding:20, backgroundColor:'#fff'},
  title:{fontSize:28, fontWeight:'bold', marginBottom:10},
  input:{width:'100%', borderWidth:1, borderColor:'#ddd', padding:12, borderRadius:10, marginBottom:10},
  btn:{backgroundColor:'#22c55e', padding:15, borderRadius:12, width:'100%', alignItems:'center', marginTop:10},
  bigBtn:{padding:20, borderRadius:15, width:'100%', alignItems:'center', marginTop:15},
  btnText:{color:'#fff', fontWeight:'bold', fontSize:18},
});

import React, { useState } from 'react';
import { View, Text, TouchableOpacity, TextInput, Alert, StyleSheet } from 'react-native';
import { doc, runTransaction, collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase';

const BANKS = ["JazzCash", "Easypaisa", "Meezan Bank", "HBL", "UBL", "JazzCash - IBAN"];

export default function Withdraw({ user, points, onBack }) {
  const [bank, setBank] = useState('JazzCash');
  const [account, setAccount] = useState('');
  const [amount, setAmount] = useState('');
  const [showBanks, setShowBanks] = useState(false);

  const submit = async () => {
    const amt = parseInt(amount);
    if (!amt || amt < 1000) return Alert.alert("Error", "Kam se kam 1000 Rs");
    if (account.length < 11) return Alert.alert("Error", "Sahi IBAN / Account Number likho");
    if (amt > points) return Alert.alert("Error", "Balance kam hai");
    try {
      const ref = doc(db, "users", user.uid);
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(ref);
        const bal = snap.data().points || 0;
        if (bal < amt) throw "Balance kam";
        tx.update(ref, { points: bal - amt });
      });
      await addDoc(collection(db, "withdraws"), {
        email: user.email, uid: user.uid,
        bankName: bank, accountNumber: account, amount: amt,
        status: "pending", createdAt: serverTimestamp()
      });
      Alert.alert("Request Sent!", amt + " Rs - " + bank);
      setAccount(''); setAmount('');
      onBack();
    } catch (e) { Alert.alert("Error", "Balance kam hai"); }
  };

  return (
    <View style={s.center}>
      <Text style={s.title}>Withdraw</Text>
      <Text style={{marginBottom:10}}>Balance: {points.toFixed(2)} Rs</Text>

      <Text style={s.label}>1. Select Bank Name</Text>
      <TouchableOpacity style={s.input} onPress={()=>setShowBanks(!showBanks)}>
        <Text>{bank} ▼</Text>
      </TouchableOpacity>
      {showBanks && BANKS.map(b => (
        <TouchableOpacity key={b} style={s.bankItem} onPress={()=>{setBank(b); setShowBanks(false);}}>
          <Text>{b}</Text>
        </TouchableOpacity>
      ))}

      <Text style={s.label}>2. IBAN / Account Number</Text>
      <TextInput style={s.input} placeholder="PKxx XXXX ya 03xx..." value={account} onChangeText={setAccount} />

      <Text style={s.label}>3. Amount</Text>
      <TextInput style={s.input} placeholder="Amount 1000" value={amount} onChangeText={setAmount} keyboardType="numeric" />

      <TouchableOpacity style={s.btn} onPress={submit}><Text style={s.btnText}>Withdraw Request Bhejo</Text></TouchableOpacity>
      <TouchableOpacity onPress={onBack}><Text style={{marginTop:20, color:'red'}}>Wapis Jao</Text></TouchableOpacity>
    </View>
  );
}
const s = StyleSheet.create({
  center:{flex:1, justifyContent:'center', alignItems:'center', padding:20, backgroundColor:'#fff'},
  title:{fontSize:24, fontWeight:'bold', marginBottom:10},
  label:{alignSelf:'flex-start', fontWeight:'bold', marginTop:10, marginBottom:5},
  input:{width:'100%', borderWidth:1, borderColor:'#ddd', padding:12, borderRadius:10, marginBottom:5, backgroundColor:'#fff'},
  bankItem:{width:'100%', padding:12, borderBottomWidth:1, borderColor:'#eee', backgroundColor:'#f9f9f9'},
  btn:{backgroundColor:'#2563eb', padding:15, borderRadius:12, width:'100%', alignItems:'center', marginTop:15},
  btnText:{color:'#fff', fontWeight:'bold', fontSize:16},
});

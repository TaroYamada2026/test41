import React, { useState, ChangeEvent } from 'react';
import CryptoJS from 'crypto-js';

export default function App2() {
  const [file, setFile] = useState<File | null>(null);
  const [md5Hash, setMd5Hash] = useState<string>('');
  const [sha256Hash, setSha256Hash] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  // ファイルが選択された時の処理
  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setMd5Hash('');
      setSha256Hash('');
    }
  };

  // ハッシュ値を計算するメイン処理
  const calculateHashes = async () => {
    if (!file) return;
    setIsProcessing(true);

    const reader = new FileReader();

    // ファイルを振る舞いが扱いやすい ArrayBuffer として読み込む
    reader.readAsArrayBuffer(file);

    reader.onload = async (event) => {
      const arrayBuffer = event.target?.result as ArrayBuffer;
      if (!arrayBuffer) {
        setIsProcessing(false);
        return;
      }

      try {
        // 1. SHA-256 の計算 (ブラウザ標準の Web Crypto API を使用)
        const sha256Buffer = await crypto.subtle.digest('SHA-256', arrayBuffer);
        const sha256Array = Array.from(new Uint8Array(sha256Buffer));
        const sha256Hex = sha256Array.map(b => b.toString(16).padStart(2, '0')).join('');
        setSha256Hash(sha256Hex);

        // 2. MD5 の計算 (crypto-js を使用)
        // CryptoJS が扱える WordArray 形式に変換
        const wordArray = CryptoJS.lib.WordArray.create(arrayBuffer as any);
        const md5Hex = CryptoJS.MD5(wordArray).toString();
        setMd5Hash(md5Hex);

      } catch (error) {
        console.error('ハッシュ計算中にエラーが発生しました:', error);
        alert('計算に失敗しました。');
      } finally {
        setIsProcessing(false);
      }
    };

    reader.onerror = () => {
      console.error('ファイルの読み込みに失敗しました。');
      setIsProcessing(false);
    };
  };

  return (
    <div style={{ padding: '20px', fontFamily: 'sans-serif', maxWidth: '600px', margin: '0 auto' }}>
      <h2>ブラウザ上でのハッシュ値計算 (MD5 / SHA-256)</h2>
      <p style={{ color: '#666' }}>※ ファイルはサーバーに送信されず、手元のブラウザ内だけで安全に処理されます。</p>
      
      <div style={{ marginBottom: '20px' }}>
        <input type="file" onChange={handleFileChange} />
      </div>

      {file && (
        <div style={{ marginBottom: '20px' }}>
          <button 
            onClick={calculateHashes} 
            disabled={isProcessing}
            style={{ padding: '8px 16px', cursor: isProcessing ? 'not-allowed' : 'pointer' }}
          >
            {isProcessing ? '計算中...' : 'ハッシュ値を計算する'}
          </button>
        </div>
      )}

      {(md5Hash || sha256Hash) && (
        <div style={{ background: '#f5f5f5', padding: '15px', borderRadius: '5px', wordBreak: 'break-all' }}>
          <h3>計算結果</h3>
          <p><strong>ファイル名:</strong> {file?.name}</p>
          <p><strong>MD5:</strong> <code style={{ color: '#d91e18' }}>{md5Hash}</code></p>
          <p><strong>SHA-256:</strong> <code style={{ color: '#1e8bc3' }}>{sha256Hash}</code></p>
        </div>
      )}
    </div>
  );
}
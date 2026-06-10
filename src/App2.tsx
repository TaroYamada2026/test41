import React, { useState, ChangeEvent } from 'react';
import SparkMD5 from 'spark-md5';
import CryptoJS from 'crypto-js';

// 1回に読み込むサイズ (2MB = 2 * 1024 * 1024 バイト)
const CHUNK_SIZE = 2097152;

export default function App2() {
  const [file, setFile] = useState<File | null>(null);
  const [md5Hash, setMd5Hash] = useState<string>('');
  const [sha256Hash, setSha256Hash] = useState<string>('');
  const [progress, setProgress] = useState<number>(0);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setMd5Hash('');
      setSha256Hash('');
      setProgress(0);
    }
  };

  // 段階的にファイルを読み込んでハッシュを計算するメイン処理
  const calculateHashesChunked = async () => {
    if (!file) return;
    setIsProcessing(true);
    setProgress(0);

    const fileReader = new FileReader();
    
    // 各ライブラリの段階的計算用インスタンスを作成
    const spark = new SparkMD5.ArrayBuffer();
    const sha256Algo = CryptoJS.algo.SHA256.create();

    let currentChunk = 0;
    const totalChunks = Math.ceil(file.size / CHUNK_SIZE);

    // 次のチャンクを読み込む関数
    const loadNextChunk = () => {
      const start = currentChunk * CHUNK_SIZE;
      const end = start + CHUNK_SIZE >= file.size ? file.size : start + CHUNK_SIZE;
      
      // ファイルを部分的に切り出して（スライスして）Blobとして読み込む
      const blob = file.slice(start, end);
      fileReader.readAsArrayBuffer(blob);
    };

    // 1つのチャンクが読み込み終わるたびに実行されるイベント
    fileReader.onload = (e) => {
      const arrayBuffer = e.target?.result as ArrayBuffer;
      if (!arrayBuffer) return;

      // 1. MD5 の更新
      spark.append(arrayBuffer);

      // 2. SHA-256 の更新 (CryptoJSが扱えるWordArrayに変換して追加)
      const wordArray = CryptoJS.lib.WordArray.create(arrayBuffer as any);
      sha256Algo.update(wordArray);

      // 進捗率の更新
      currentChunk++;
      setProgress(Math.round((currentChunk / totalChunks) * 100));

      if (currentChunk < totalChunks) {
        // まだ後ろにデータがあれば、次のチャンクを読み込む
        loadNextChunk();
      } else {
        // すべての読み込みが完了したら、最終結果を算出
        const finalMd5 = spark.end();
        const finalSha256 = sha256Algo.finalize().toString();

        setMd5Hash(finalMd5);
        setSha256Hash(finalSha256);
        setIsProcessing(false);
      }
    };

    fileReader.onerror = () => {
      console.error('ファイルの読み込み中にエラーが発生しました。');
      alert('ファイルの読み込みに失敗しました。');
      setIsProcessing(false);
    };

    // 最初のチャンク読み込みを開始
    loadNextChunk();
  };

  return (
    <div style={{ padding: '20px', fontFamily: 'sans-serif', maxWidth: '600px', margin: '0 auto' }}>
      <h2>大容量対応 ハッシュ値ストリーミング計算</h2>
      <p style={{ color: '#666' }}>※ 2MBずつ分割処理するため、数GBのファイルでもブラウザがクラッシュしません。</p>
      
      <div style={{ marginBottom: '20px' }}>
        <input type="file" onChange={handleFileChange} disabled={isProcessing} />
      </div>

      {file && (
        <div style={{ marginBottom: '20px' }}>
          <button 
            onClick={calculateHashesChunked} 
            disabled={isProcessing}
            style={{ padding: '8px 16px', cursor: isProcessing ? 'not-allowed' : 'pointer' }}
          >
            {isProcessing ? `計算中 (${progress}%)` : 'ハッシュ値を計算する'}
          </button>
        </div>
      )}

      {isProcessing && (
        <div style={{ width: '100%', bg: '#eee', height: '10px', backgroundColor: '#e0e0e0', borderRadius: '5px', marginBottom: '20px', overflow: 'hidden' }}>
          <div style={{ width: `${progress}%`, height: '100%', backgroundColor: '#4caf50', transition: 'width 0.1s' }}></div>
        </div>
      )}

      {(md5Hash || sha256Hash) && (
        <div style={{ background: '#f5f5f5', padding: '15px', borderRadius: '5px', wordBreak: 'break-all' }}>
          <h3>計算結果</h3>
          <p><strong>ファイル名:</strong> {file?.name}</p>
          <p><strong>サイズ:</strong> {(file!.size / 1024 / 1024).toFixed(2)} MB</p>
          <p><strong>MD5:</strong> <code style={{ color: '#d91e18', fontWeight: 'bold' }}>{md5Hash}</code></p>
          <p><strong>SHA-256:</strong> <code style={{ color: '#1e8bc3', fontWeight: 'bold' }}>{sha256Hash}</code></p>
        </div>
      )}
    </div>
  );
}

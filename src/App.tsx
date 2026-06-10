import React, { useState, ChangeEvent } from 'react';
import SparkMD5 from 'spark-md5';

export default function App() {
  const [file, setFile] = useState<File | null>(null);
  const [md5, setMd5] = useState<string>('');
  const [progress, setProgress] = useState<number>(0);
  const [isCalculating, setIsCalculating] = useState<boolean>(false);

  // ファイルが選択された時の処理
  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setMd5('');
      setProgress(0);
    }
  };

  // MD5の計算処理（チャンク分割読み込み）
  const calculateMD5 = () => {
    if (!file) return;

    setIsCalculating(true);
    setMd5('');
    setProgress(0);

    const fileReader = new FileReader();
    const spark = new SparkMD5.ArrayBuffer();
    
    // 2MBごとにファイルを分割して読み込む
    const chunkSize = 2 * 1024 * 1024; 
    let currentChunk = 0;
    const chunks = Math.ceil(file.size / chunkSize);

    // 次のチャンクを読み込む関数
    const loadNext = () => {
      const start = currentChunk * chunkSize;
      const end = start + chunkSize >= file.size ? file.size : start + chunkSize;
      fileReader.readAsArrayBuffer(file.slice(start, end));
    };

    // 1つのチャンクの読み込みが完了した時の処理
    fileReader.onload = (e: ProgressEvent<FileReader>) => {
      if (e.target?.result instanceof ArrayBuffer) {
        spark.append(e.target.result); // MD5計算器にデータを追加
        currentChunk++;

        // 進捗率を更新
        setProgress(Math.round((currentChunk / chunks) * 100));

        if (currentChunk < chunks) {
          loadNext(); // まだ残りがあれば次のチャンクへ
        } else {
          // すべての読み込みが完了したら最終的なMD5を算出
          setMd5(spark.end());
          setIsCalculating(false);
        }
      }
    };

    fileReader.onerror = () => {
      alert('ファイルの読み込み中にエラーが発生しました。');
      setIsCalculating(false);
    };

    // 計算を開始
    loadNext();
  };

  return (
    <div style={{ padding: '40px', fontFamily: 'sans-serif', maxWidth: '500px', margin: '0 auto' }}>
      <h2>ブラウザ内 MD5 ハッシュ計算機</h2>
      <p style={{ fontSize: '14px', color: '#666' }}>※ サーバーへのファイル送信は一切行われません。</p>
      
      <div style={{ margin: '20px 0' }}>
        <input 
          type="file" 
          onChange={handleFileChange} 
          disabled={isCalculating}
        />
      </div>

      {file && (
        <div style={{ marginBottom: '20px' }}>
          <p><strong>ファイル名:</strong> {file.name}</p>
          <p><strong>サイズ:</strong> {(file.size / 1024 / 1024).toFixed(2)} MB</p>
          
          <button 
            onClick={calculateMD5} 
            disabled={isCalculating}
            style={{
              padding: '10px 20px',
              backgroundColor: isCalculating ? '#ccc' : '#0070f3',
              color: '#fff',
              border: 'none',
              borderRadius: '5px',
              cursor: isCalculating ? 'not-allowed' : 'pointer',
              fontSize: '16px'
            }}
          >
            {isCalculating ? '計算中...' : 'MD5を計算する'}
          </button>
        </div>
      )}

      {isCalculating && (
        <div style={{ marginTop: '20px' }}>
          <div style={{ width: '100%', backgroundColor: '#eee', borderRadius: '5px', height: '10px' }}>
            <div style={{ width: `${progress}%`, backgroundColor: '#0070f3', height: '100%', borderRadius: '5px', transition: 'width 0.1s' }}></div>
          </div>
          <p style={{ textAlign: 'right', fontSize: '14px', margin: '5px 0 0' }}>{progress}% 完了</p>
        </div>
      )}

      {md5 && (
        <div style={{ marginTop: '30px', padding: '15px', backgroundColor: '#f0f9ff', borderRadius: '5px', border: '1px solid #bae6fd' }}>
          <h3 style={{ margin: '0 0 10px 0', color: '#0369a1' }}>計算結果 (MD5)</h3>
          <code style={{ display: 'block', wordBreak: 'break-all', backgroundColor: '#fff', padding: '10px', borderRadius: '3px', border: '1px solid #e0e0e0', fontSize: '16px' }}>
            {md5}
          </code>
        </div>
      )}
    </div>
  );
}

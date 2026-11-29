import React, { useState } from 'react';
import { 
  Database, 
  Server, 
  Layers, 
  Copy, 
  Check, 
  X, 
  Code, 
  FileCode, 
  Download,
  ShieldCheck,
  Lock,
  Key,
  Terminal,
  Cpu,
  AlertTriangle,
  Play,
  CheckCircle2
} from 'lucide-react';
import { postgresSchemaSql } from '../data/dbSchemaSql';
import { 
  golangMainGo, 
  golangJwtMiddleware, 
  golangSqlInjectionDefense, 
  dockerComposePostgres, 
  neonDbGuideText 
} from '../data/golangBackendSpecs';
import { generateSimulatedJwt, encryptSensitiveField, simulateSqlInjectionTest } from '../utils/jwtSecurity';
import { User } from '../types';

interface SystemArchitectureModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser?: User;
}

export const SystemArchitectureModal: React.FC<SystemArchitectureModalProps> = ({
  isOpen,
  onClose,
  currentUser,
}) => {
  const [activeTab, setActiveTab] = useState<'golang' | 'neondb' | 'jwt' | 'sqlinjection' | 'ddl'>('golang');
  const [copiedText, setCopiedText] = useState<string | null>(null);

  // SQL Injection interactive tester state
  const [testSqlInput, setTestSqlInput] = useState<string>("3201019901900001' OR '1'='1");
  const [sqlTestResult, setSqlTestResult] = useState(() => simulateSqlInjectionTest("3201019901900001' OR '1'='1"));

  if (!isOpen) return null;

  // JWT preview based on current user
  const user = currentUser || {
    id: 'usr_admin_1',
    name: 'Drs. H. Mulyadi, M.Si',
    email: 'kades@sukamaju.desa.id',
    role: 'super_admin' as const,
  };
  const simulatedJwt = generateSimulatedJwt(user.id, user.name, user.email, user.role);

  // Encryption sample
  const sampleEncryptedNik = encryptSensitiveField('3201012304850002');

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(label);
    setTimeout(() => setCopiedText(null), 2000);
  };

  const handleRunSqlTest = () => {
    setSqlTestResult(simulateSqlInjectionTest(testSqlInput));
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
      <div className="bg-white rounded-3xl max-w-5xl w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden border border-slate-200">
        {/* Header */}
        <div className="bg-slate-950 text-white p-5 sm:px-8 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-500 to-blue-600 text-white flex items-center justify-center shadow-lg shadow-cyan-500/25">
              <Cpu size={22} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold">Arsitektur Backend Golang & PostgreSQL NeonDB</h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                  Port 5432 & JWT
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Spesifikasi REST API Golang Fiber, Proteksi SQL Injection, Enkripsi AES-256, & Docker Compose
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        {/* Tab Selector */}
        <div className="bg-slate-100 px-6 py-2.5 border-b border-slate-200 flex items-center gap-2 overflow-x-auto no-scrollbar">
          <button
            onClick={() => setActiveTab('golang')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer shrink-0 ${
              activeTab === 'golang'
                ? 'bg-white text-cyan-800 shadow-xs border border-slate-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Code size={14} className="text-cyan-600" />
            <span>Backend Golang (Fiber)</span>
          </button>

          <button
            onClick={() => setActiveTab('neondb')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer shrink-0 ${
              activeTab === 'neondb'
                ? 'bg-white text-emerald-800 shadow-xs border border-slate-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Server size={14} className="text-emerald-600" />
            <span>NeonDB & Docker (5432)</span>
          </button>

          <button
            onClick={() => setActiveTab('jwt')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer shrink-0 ${
              activeTab === 'jwt'
                ? 'bg-white text-blue-800 shadow-xs border border-slate-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Key size={14} className="text-blue-600" />
            <span>Autentikasi JWT & Enkripsi</span>
          </button>

          <button
            onClick={() => setActiveTab('sqlinjection')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer shrink-0 ${
              activeTab === 'sqlinjection'
                ? 'bg-white text-rose-800 shadow-xs border border-slate-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ShieldCheck size={14} className="text-rose-600" />
            <span>Simulasi Anti SQL Injection</span>
          </button>

          <button
            onClick={() => setActiveTab('ddl')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer shrink-0 ${
              activeTab === 'ddl'
                ? 'bg-white text-purple-800 shadow-xs border border-slate-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Database size={14} className="text-purple-600" />
            <span>Skema DDL PostgreSQL</span>
          </button>
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 text-slate-800">
          {/* TAB 1: GOLANG SOURCE CODE */}
          {activeTab === 'golang' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Arsitektur Server Golang (Fiber + pgxpool)</h3>
                  <p className="text-xs text-slate-500">
                    High-performance asynchronous Golang engine dengan connection pooling ke NeonDB / PostgreSQL (Port 5432).
                  </p>
                </div>
                <button
                  onClick={() => handleCopy(golangMainGo, 'golang')}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-700 hover:bg-cyan-600 text-white font-bold text-xs transition cursor-pointer"
                >
                  {copiedText === 'golang' ? <Check size={14} /> : <Copy size={14} />}
                  <span>{copiedText === 'golang' ? 'Tersalin!' : 'Salin Kode main.go'}</span>
                </button>
              </div>

              <div className="rounded-2xl bg-slate-950 p-4 font-mono text-xs text-cyan-300 border border-slate-800 shadow-inner overflow-x-auto max-h-96">
                <pre>{golangMainGo}</pre>
              </div>

              <div className="pt-2">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Middleware Validasi JWT Golang (Bearer Token Handler):
                </h4>
                <div className="rounded-2xl bg-slate-950 p-4 font-mono text-xs text-blue-300 border border-slate-800 shadow-inner overflow-x-auto max-h-72">
                  <pre>{golangJwtMiddleware}</pre>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: NEONDB & DOCKER (PORT 5432) */}
          {activeTab === 'neondb' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Konfigurasi Docker & NeonDB Serverless (Port 5432)</h3>
                  <p className="text-xs text-slate-500">
                    Orkestrasi kontainer database PostgreSQL 16 dengan persistent volume dan konektivitas cloud NeonDB.
                  </p>
                </div>
                <button
                  onClick={() => handleCopy(dockerComposePostgres, 'docker')}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-xs transition cursor-pointer"
                >
                  {copiedText === 'docker' ? <Check size={14} /> : <Copy size={14} />}
                  <span>{copiedText === 'docker' ? 'Tersalin!' : 'Salin docker-compose.yml'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl border border-emerald-200 bg-emerald-50/30 space-y-2">
                  <div className="flex items-center gap-2 font-bold text-xs text-emerald-900">
                    <Server size={16} className="text-emerald-600" />
                    <span>NeonDB Cloud Serverless (neondb.com)</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    NeonDB menyediakan PostgreSQL serverless dengan fitur auto-suspend, instant branching, dan koneksi TLS terenkripsi.
                  </p>
                  <div className="p-2.5 rounded-xl bg-slate-900 text-emerald-300 font-mono text-[11px] overflow-x-auto">
                    postgres://user:pass@ep-cool-123.us-east-2.aws.neon.tech/neondb?sslmode=require
                  </div>
                </div>

                <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-2">
                  <div className="flex items-center gap-2 font-bold text-xs text-slate-900">
                    <Database size={16} className="text-blue-600" />
                    <span>Lokal Docker Container (Port 5432)</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Menjalankan instance database mandiri di server on-premise desa menggunakan port standar 5432.
                  </p>
                  <div className="p-2.5 rounded-xl bg-slate-900 text-cyan-300 font-mono text-[11px] overflow-x-auto">
                    ports: ["5432:5432"] | healthcheck: pg_isready
                  </div>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">docker-compose.yml</h4>
                <div className="rounded-2xl bg-slate-950 p-4 font-mono text-xs text-emerald-300 border border-slate-800 shadow-inner overflow-x-auto max-h-80">
                  <pre>{dockerComposePostgres}</pre>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: JWT AUTHENTICATION & SENSITIVE DATA ENCRYPTION */}
          {activeTab === 'jwt' && (
            <div className="space-y-5">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Spesifikasi Autentikasi JWT & Enkripsi AES-256</h3>
                <p className="text-xs text-slate-500">
                  Standar keamanan otentikasi berbasis stateless token dan proteksi privasi NIK/KK kependudukan.
                </p>
              </div>

              {/* Live JWT Token Box */}
              <div className="p-5 rounded-2xl border border-blue-200 bg-blue-50/30 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-bold text-xs text-blue-900">
                    <Key size={16} className="text-blue-600" />
                    <span>Live JWT Token (Akun Saat Ini: {user.name} - {user.role})</span>
                  </div>
                  <button
                    onClick={() => handleCopy(simulatedJwt.token, 'jwt-token')}
                    className="text-xs text-blue-700 hover:text-blue-900 font-bold flex items-center gap-1"
                  >
                    {copiedText === 'jwt-token' ? <Check size={13} /> : <Copy size={13} />}
                    <span>{copiedText === 'jwt-token' ? 'Tersalin' : 'Salin Token'}</span>
                  </button>
                </div>

                <div className="p-3 rounded-xl bg-slate-900 text-blue-300 font-mono text-[11px] break-all border border-slate-800">
                  Bearer {simulatedJwt.token}
                </div>

                {/* Decoded Claims */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-white border border-slate-200">
                    <div className="text-[11px] font-bold text-slate-400 uppercase">Decoded Payload Claims:</div>
                    <div className="mt-1 space-y-0.5 font-mono text-[11px] text-slate-700">
                      <div><b>sub (User ID):</b> {simulatedJwt.payload.sub}</div>
                      <div><b>name:</b> {simulatedJwt.payload.name}</div>
                      <div><b>role:</b> <span className="text-emerald-700 font-bold">{simulatedJwt.payload.role}</span></div>
                      <div><b>issuer:</b> {simulatedJwt.payload.iss}</div>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-white border border-slate-200">
                    <div className="text-[11px] font-bold text-slate-400 uppercase">RBAC Permissions Granted:</div>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {simulatedJwt.payload.permissions.map((p) => (
                        <span key={p} className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-mono text-[10px]">
                          {p}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Sensitive Data Encryption Example */}
              <div className="p-5 rounded-2xl border border-slate-200 bg-white space-y-3">
                <div className="flex items-center gap-2 font-bold text-xs text-slate-900">
                  <Lock size={16} className="text-amber-600" />
                  <span>Enkripsi Data Sensitif (AES-256-GCM pada Kolom NIK & KK)</span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Data NIK kependudukan disimpan secara terenkripsi di tabel PostgreSQL NeonDB sehingga administrator database atau pihak ketiga tidak dapat membaca nomor induk secara langsung tanpa kunci rahasia HSM/KMS.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <div className="text-[10px] text-slate-400 uppercase font-bold">Input Plaintext Asli</div>
                    <div className="font-mono font-bold text-slate-900 mt-1">3201012304850002</div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <div className="text-[10px] text-slate-400 uppercase font-bold">Tampilan Masking UI</div>
                    <div className="font-mono font-bold text-amber-800 mt-1">{sampleEncryptedNik.maskedPreview}</div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <div className="text-[10px] text-slate-400 uppercase font-bold">Ciphertext di Database NeonDB</div>
                    <div className="font-mono text-[10px] text-emerald-700 mt-1 truncate">{sampleEncryptedNik.ciphertext}</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: SQL INJECTION DEFENSE & SIMULATION */}
          {activeTab === 'sqlinjection' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Simulasi & Uji Ketahanan Anti SQL Injection</h3>
                <p className="text-xs text-slate-500">
                  Bagaimana arsitektur Golang + PostgreSQL parameterized queries melindungi database dari serangan manipulasi query.
                </p>
              </div>

              {/* Interactive Tester Input */}
              <div className="p-5 rounded-2xl border border-rose-200 bg-rose-50/20 space-y-3">
                <label className="block text-xs font-bold text-slate-700">
                  Uji Masukan Input NIK (Coba payload SQL Injection berbahaya):
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={testSqlInput}
                    onChange={(e) => setTestSqlInput(e.target.value)}
                    className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 font-mono text-xs bg-white text-slate-900 focus:outline-none focus:border-rose-500"
                    placeholder="Contoh: 320101' OR '1'='1"
                  />
                  <button
                    onClick={handleRunSqlTest}
                    className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs flex items-center gap-1 transition cursor-pointer"
                  >
                    <Play size={13} />
                    <span>Uji Sanitasi</span>
                  </button>
                </div>

                <div className="flex flex-wrap gap-2 text-[11px]">
                  <span className="text-slate-500">Preset Uji Cepat:</span>
                  <button
                    onClick={() => {
                      const val = "3201019901900001' OR '1'='1";
                      setTestSqlInput(val);
                      setSqlTestResult(simulateSqlInjectionTest(val));
                    }}
                    className="px-2 py-0.5 rounded bg-slate-200 hover:bg-slate-300 text-slate-800 font-mono cursor-pointer"
                  >
                    ' OR '1'='1
                  </button>
                  <button
                    onClick={() => {
                      const val = "3201019901900001'; DROP TABLE warga; --";
                      setTestSqlInput(val);
                      setSqlTestResult(simulateSqlInjectionTest(val));
                    }}
                    className="px-2 py-0.5 rounded bg-slate-200 hover:bg-slate-300 text-slate-800 font-mono cursor-pointer"
                  >
                    ; DROP TABLE warga; --
                  </button>
                  <button
                    onClick={() => {
                      const val = "3201012304850002";
                      setTestSqlInput(val);
                      setSqlTestResult(simulateSqlInjectionTest(val));
                    }}
                    className="px-2 py-0.5 rounded bg-slate-200 hover:bg-slate-300 text-slate-800 font-mono cursor-pointer"
                  >
                    Input Normal (Valid NIK)
                  </button>
                </div>
              </div>

              {/* Comparison Box */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                {/* Vulnerable Concatenation */}
                <div className="p-4 rounded-2xl border border-red-300 bg-red-50/40 space-y-2">
                  <div className="flex items-center gap-1.5 font-bold text-red-900">
                    <AlertTriangle size={15} className="text-red-600" />
                    <span>Metode Rawan (Raw String Concatenation)</span>
                  </div>
                  <p className="text-[11px] text-red-800 leading-snug">
                    Query dieksekusi secara harfiah. Karakter quote (') memecah query dan mengeksekusi instruksi peretas.
                  </p>
                  <div className="p-3 rounded-xl bg-slate-900 text-red-400 font-mono text-[11px] overflow-x-auto">
                    {sqlTestResult.vulnerableQueryPreview}
                  </div>
                </div>

                {/* Safe Parameterized Query */}
                <div className="p-4 rounded-2xl border border-emerald-300 bg-emerald-50/40 space-y-2">
                  <div className="flex items-center gap-1.5 font-bold text-emerald-900">
                    <CheckCircle2 size={15} className="text-emerald-600" />
                    <span>Metode Aman (Golang Parameterized Query $1)</span>
                  </div>
                  <p className="text-[11px] text-emerald-800 leading-snug">
                    Mesin PostgreSQL memperlakukan seluruh input sebagai parameter literal. Kode SQL tidak dapat disusupi.
                  </p>
                  <div className="p-3 rounded-xl bg-slate-900 text-emerald-400 font-mono text-[11px] overflow-x-auto">
                    {sqlTestResult.parameterizedQueryPreview}
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-100 text-xs text-slate-700 leading-relaxed">
                {sqlTestResult.explanation}
              </div>

              <div>
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Implementasi Repository Golang (Parameterized Query):
                </h4>
                <div className="rounded-2xl bg-slate-950 p-4 font-mono text-xs text-emerald-300 border border-slate-800 shadow-inner overflow-x-auto max-h-72">
                  <pre>{golangSqlInjectionDefense}</pre>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: DDL DATABASE SCHEMA */}
          {activeTab === 'ddl' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-800">Skema SQL Lengkap (PostgreSQL / NeonDB DDL)</h3>
                  <p className="text-xs text-slate-500">
                    DDL tabel users, keluarga, warga, umkm, produk, surat, indexes B-Tree, dan PostGIS trigger.
                  </p>
                </div>

                <button
                  onClick={() => handleCopy(postgresSchemaSql, 'sql')}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-purple-700 text-white font-bold text-xs hover:bg-purple-600 shadow-sm transition cursor-pointer"
                >
                  {copiedText === 'sql' ? <Check size={14} /> : <Copy size={14} />}
                  <span>{copiedText === 'sql' ? 'Tersalin!' : 'Salin Kode SQL'}</span>
                </button>
              </div>

              <div className="rounded-2xl bg-slate-950 p-4 sm:p-5 overflow-x-auto text-xs font-mono text-emerald-400 border border-slate-800 shadow-inner max-h-96">
                <pre>{postgresSchemaSql}</pre>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { ArrowLeft, TrendingUp, Brain } from 'lucide-react';
import { Button } from '../components/ui/button';

interface ScoreRecord {
  id: string;
  date: string;
  testNumber: number;
  scores: {
    korean: number;
    math: number;
    english: number;
  };
}

interface ChangeData {
  testNumber: number;
  koreanChange: number;
  mathChange: number;
  englishChange: number;
}

// 과목별 가중치 (머신러닝 개념 설명용)
const SUBJECT_WEIGHTS = {
  korean: 0.3,
  math: 0.5,
  english: 0.2,
};

// 최근 성적에 더 높은 가중치 부여 (시간 가중치)
const TIME_WEIGHTS = {
  recent: 0.7,    // 최근 변화량
  previous: 0.3,  // 이전 변화량
};

export default function GraphPage() {
  const navigate = useNavigate();
  const [scoreHistory, setScoreHistory] = useState<ScoreRecord[]>([]);
  const [showMLExplanation, setShowMLExplanation] = useState(false);

  useEffect(() => {
    const savedHistory = localStorage.getItem('scoreHistory');
    if (savedHistory) {
      setScoreHistory(JSON.parse(savedHistory));
    }
  }, []);

  // 점수 추이 데이터
  const scoreChartData = useMemo(() => {
    return scoreHistory.map((record) => ({
      testNumber: `${record.testNumber}회`,
      국어: record.scores.korean,
      영어: record.scores.english,
      수학: record.scores.math,
    }));
  }, [scoreHistory]);

  // 성적 변화량 계산
  const changeData = useMemo(() => {
    const changes: ChangeData[] = [];
    for (let i = 1; i < scoreHistory.length; i++) {
      const prev = scoreHistory[i - 1];
      const curr = scoreHistory[i];
      changes.push({
        testNumber: curr.testNumber,
        koreanChange: curr.scores.korean - prev.scores.korean,
        mathChange: curr.scores.math - prev.scores.math,
        englishChange: curr.scores.english - prev.scores.english,
      });
    }
    return changes;
  }, [scoreHistory]);

  // 변화량 그래프 데이터
  const changeChartData = useMemo(() => {
    return changeData.map((change) => ({
      testNumber: `${change.testNumber}회`,
      국어: change.koreanChange,
      영어: change.englishChange,
      수학: change.mathChange,
    }));
  }, [changeData]);

  // 가중치 기반 성장 지표 계산
  const growthMetrics = useMemo(() => {
    if (changeData.length === 0) return null;

    const recentChange = changeData[changeData.length - 1];
    const previousChange = changeData.length > 1 ? changeData[changeData.length - 2] : recentChange;

    // 과목별 가중 변화량 계산
    const recentWeighted =
      recentChange.koreanChange * SUBJECT_WEIGHTS.korean +
      recentChange.mathChange * SUBJECT_WEIGHTS.math +
      recentChange.englishChange * SUBJECT_WEIGHTS.english;

    const previousWeighted =
      previousChange.koreanChange * SUBJECT_WEIGHTS.korean +
      previousChange.mathChange * SUBJECT_WEIGHTS.math +
      previousChange.englishChange * SUBJECT_WEIGHTS.english;

    // 시간 가중치 적용 (최근 변화에 더 높은 가중치)
    const totalGrowthScore =
      recentWeighted * TIME_WEIGHTS.recent +
      previousWeighted * TIME_WEIGHTS.previous;

    return {
      recentWeighted,
      previousWeighted,
      totalGrowthScore,
      recentChange,
    };
  }, [changeData]);

  // 다음 시험 성적 예측
  const prediction = useMemo(() => {
    if (scoreHistory.length < 2 || !growthMetrics) return null;

    const lastScore = scoreHistory[scoreHistory.length - 1].scores;
    const growthRate = growthMetrics.totalGrowthScore;

    return {
      korean: Math.max(0, Math.min(100, Math.round(lastScore.korean + growthRate * SUBJECT_WEIGHTS.korean * 10))),
      math: Math.max(0, Math.min(100, Math.round(lastScore.math + growthRate * SUBJECT_WEIGHTS.math * 10))),
      english: Math.max(0, Math.min(100, Math.round(lastScore.english + growthRate * SUBJECT_WEIGHTS.english * 10))),
    };
  }, [scoreHistory, growthMetrics]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 p-4 max-w-4xl mx-auto">
      {/* 헤더 */}
      <div className="flex items-center mb-6 mt-4">
        <Button
          onClick={() => navigate('/dashboard')}
          variant="ghost"
          className="p-2"
        >
          <ArrowLeft className="w-6 h-6 text-gray-700" />
        </Button>
        <h1 className="text-2xl font-bold text-gray-800 ml-2">성적 분석 & 예측</h1>
      </div>

      {scoreHistory.length < 2 && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 mb-6">
          <p className="text-yellow-800 text-center">
            성적 변화량 분석을 위해서는 최소 2회 이상의 시험 성적이 필요합니다.
          </p>
        </div>
      )}

      {/* 그래프 컨테이너 */}
      <div className="space-y-6">
        {/* 점수 추이 그래프 */}
        {scoreHistory.length > 0 && (
          <div className="bg-white/90 backdrop-blur-sm rounded-xl p-5 border border-gray-200 shadow-lg">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">📈 점수 추이</h2>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={scoreChartData} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="testNumber" />
                <YAxis domain={[0, 100]} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="국어" stroke="#a855f7" strokeWidth={2} dot={{ r: 4 }} />
                <Line type="monotone" dataKey="영어" stroke="#3b82f6" strokeWidth={2} dot={{ r: 4 }} />
                <Line type="monotone" dataKey="수학" stroke="#10b981" strokeWidth={2} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* 성적 변화량 그래프 */}
        {changeData.length > 0 && (
          <div className="bg-white/90 backdrop-blur-sm rounded-xl p-5 border border-gray-200 shadow-lg">
            <h2 className="text-lg font-semibold text-gray-800 mb-2 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-green-600" />
              성적 변화량 (이전 시험 대비)
            </h2>
            <p className="text-sm text-gray-600 mb-4">
              양수(+)는 점수 상승, 음수(-)는 점수 하락을 의미합니다
            </p>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={changeChartData} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="testNumber" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="국어" fill="#a855f7" />
                <Bar dataKey="영어" fill="#3b82f6" />
                <Bar dataKey="수학" fill="#10b981" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* 가중치 기반 성장 분석 */}
        {growthMetrics && (
          <div className="bg-white/90 backdrop-blur-sm rounded-xl p-5 border border-gray-200 shadow-lg">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">📊 가중치 기반 성장 분석</h2>
            <div className="space-y-3">
              <div className="bg-purple-50 rounded-lg p-4">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-gray-700 font-medium">최근 변화 (가중치: {TIME_WEIGHTS.recent})</span>
                  <span className={`text-xl font-bold ${growthMetrics.recentWeighted >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {growthMetrics.recentWeighted >= 0 ? '+' : ''}{growthMetrics.recentWeighted.toFixed(2)}
                  </span>
                </div>
                <div className="text-sm text-gray-600">
                  국어({growthMetrics.recentChange.koreanChange >= 0 ? '+' : ''}{growthMetrics.recentChange.koreanChange}) × {SUBJECT_WEIGHTS.korean} +
                  영어({growthMetrics.recentChange.englishChange >= 0 ? '+' : ''}{growthMetrics.recentChange.englishChange}) × {SUBJECT_WEIGHTS.english} +
                  수학({growthMetrics.recentChange.mathChange >= 0 ? '+' : ''}{growthMetrics.recentChange.mathChange}) × {SUBJECT_WEIGHTS.math}
                </div>
              </div>

              <div className="bg-blue-50 rounded-lg p-4">
                <div className="flex justify-between items-center">
                  <span className="text-gray-700 font-medium">종합 성장 지표</span>
                  <span className={`text-2xl font-bold ${growthMetrics.totalGrowthScore >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {growthMetrics.totalGrowthScore >= 0 ? '+' : ''}{growthMetrics.totalGrowthScore.toFixed(2)}
                  </span>
                </div>
                <div className="text-xs text-gray-600 mt-2">
                  = (최근 변화 × {TIME_WEIGHTS.recent}) + (이전 변화 × {TIME_WEIGHTS.previous})
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 다음 시험 성적 예측 */}
        {prediction && (
          <div className="bg-gradient-to-br from-purple-100 to-blue-100 rounded-xl p-5 border border-purple-300 shadow-lg">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">🔮 다음 시험 성적 예측</h2>
            <p className="text-sm text-gray-700 mb-4">
              과거 성적 변화 패턴과 가중치를 기반으로 예측한 점수입니다
            </p>
            <div className="grid grid-cols-3 gap-3">
              <div className="bg-white rounded-lg p-4 text-center">
                <p className="text-sm text-gray-600 mb-1">국어</p>
                <p className="text-3xl font-bold text-purple-600">{prediction.korean}</p>
              </div>
              <div className="bg-white rounded-lg p-4 text-center">
                <p className="text-sm text-gray-600 mb-1">영어</p>
                <p className="text-3xl font-bold text-blue-600">{prediction.english}</p>
              </div>
              <div className="bg-white rounded-lg p-4 text-center">
                <p className="text-sm text-gray-600 mb-1">수학</p>
                <p className="text-3xl font-bold text-green-600">{prediction.math}</p>
              </div>
            </div>
          </div>
        )}

        {/* 머신러닝 원리 설명 버튼 */}
        <Button
          onClick={() => setShowMLExplanation(!showMLExplanation)}
          className="w-full bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 text-white font-medium py-3 rounded-lg shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2"
        >
          <Brain className="w-5 h-5" />
          {showMLExplanation ? '머신러닝 설명 닫기' : '머신러닝 원리 이해하기'}
        </Button>

        {/* 머신러닝 원리 설명 섹션 */}
        {showMLExplanation && (
          <div className="bg-white/90 backdrop-blur-sm rounded-xl p-6 border border-indigo-200 shadow-lg space-y-4">
            <h2 className="text-xl font-bold text-indigo-600 mb-4">🧠 머신러닝 원리 설명</h2>

            <div className="space-y-4">
              <div className="bg-indigo-50 rounded-lg p-4">
                <h3 className="font-semibold text-gray-800 mb-2">1. 데이터 수집 📊</h3>
                <p className="text-sm text-gray-700">
                  여러 시험의 성적을 입력받아 데이터를 축적합니다. 이것이 머신러닝의 첫 단계인 <strong>데이터 수집</strong>입니다.
                </p>
              </div>

              <div className="bg-purple-50 rounded-lg p-4">
                <h3 className="font-semibold text-gray-800 mb-2">2. 특징 추출 (Feature Engineering) 🔍</h3>
                <p className="text-sm text-gray-700 mb-2">
                  원본 데이터에서 의미 있는 정보를 추출합니다. 이 프로그램에서는:
                </p>
                <ul className="text-sm text-gray-700 list-disc list-inside space-y-1">
                  <li><strong>변화량</strong>: 이전 시험 대비 점수 변화 (증가/감소)</li>
                  <li><strong>추세</strong>: 성적이 꾸준히 오르는지, 내리는지</li>
                  <li><strong>과목별 패턴</strong>: 어떤 과목이 더 변화가 큰지</li>
                </ul>
              </div>

              <div className="bg-blue-50 rounded-lg p-4">
                <h3 className="font-semibold text-gray-800 mb-2">3. 가중치 적용 (Weighting) ⚖️</h3>
                <p className="text-sm text-gray-700 mb-2">
                  모든 데이터가 똑같이 중요한 것은 아닙니다. 이 프로그램에서는 두 종류의 가중치를 사용합니다:
                </p>
                <div className="space-y-2 mt-2">
                  <div className="bg-white rounded p-2">
                    <p className="text-xs font-semibold text-gray-700">과목별 가중치</p>
                    <p className="text-xs text-gray-600">
                      수학 ({SUBJECT_WEIGHTS.math}) &gt; 국어 ({SUBJECT_WEIGHTS.korean}) &gt; 영어 ({SUBJECT_WEIGHTS.english})
                      <br />수학에 더 높은 가중치를 부여하여 수학 성적 변화를 더 중요하게 고려합니다.
                    </p>
                  </div>
                  <div className="bg-white rounded p-2">
                    <p className="text-xs font-semibold text-gray-700">시간별 가중치</p>
                    <p className="text-xs text-gray-600">
                      최근 변화 ({TIME_WEIGHTS.recent}) &gt; 이전 변화 ({TIME_WEIGHTS.previous})
                      <br />최근 성적 변화에 더 높은 가중치를 부여하여 최신 학습 패턴을 더 반영합니다.
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-green-50 rounded-lg p-4">
                <h3 className="font-semibold text-gray-800 mb-2">4. 예측 (Prediction) 🔮</h3>
                <p className="text-sm text-gray-700 mb-2">
                  과거 데이터와 가중치를 바탕으로 다음 시험 성적을 예측합니다:
                </p>
                <div className="bg-white rounded p-2 mt-2">
                  <code className="text-xs text-gray-700">
                    다음 점수 = 현재 점수 + (종합 성장 지표 × 과목별 가중치 × 10)
                  </code>
                </div>
                <p className="text-xs text-gray-600 mt-2">
                  이것은 단순한 <strong>선형 회귀(Linear Regression)</strong> 모델과 유사한 방식입니다.
                </p>
              </div>

              <div className="bg-yellow-50 rounded-lg p-4">
                <h3 className="font-semibold text-gray-800 mb-2">💡 실제 머신러닝과의 연결</h3>
                <p className="text-sm text-gray-700">
                  이 프로그램은 머신러닝의 핵심 개념을 보여줍니다:
                </p>
                <ul className="text-xs text-gray-700 list-disc list-inside space-y-1 mt-2">
                  <li><strong>지도 학습</strong>: 과거 데이터(입력)와 결과(점수)를 학습</li>
                  <li><strong>특징 공학</strong>: 변화량, 추세 등 의미 있는 특징 추출</li>
                  <li><strong>가중치 학습</strong>: 중요한 요소에 높은 가중치 부여</li>
                  <li><strong>예측 모델</strong>: 학습한 패턴으로 미래 값 예측</li>
                </ul>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

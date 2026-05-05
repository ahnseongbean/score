import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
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

export default function ScoreInput() {
  const navigate = useNavigate();
  const [scores, setScores] = useState({
    korean: '',
    math: '',
    english: ''
  });
  const [testDate, setTestDate] = useState(new Date().toISOString().split('T')[0]);
  const [scoreHistory, setScoreHistory] = useState<ScoreRecord[]>([]);

  useEffect(() => {
    const savedHistory = localStorage.getItem('scoreHistory');
    if (savedHistory) {
      setScoreHistory(JSON.parse(savedHistory));
    }
  }, []);

  const handleScoreChange = (subject: string, value: string) => {
    setScores(prev => ({
      ...prev,
      [subject]: value
    }));
  };

  const handleAddScore = () => {
    const korean = parseInt(scores.korean) || 0;
    const math = parseInt(scores.math) || 0;
    const english = parseInt(scores.english) || 0;

    if (korean === 0 && math === 0 && english === 0) {
      alert('점수를 입력해주세요.');
      return;
    }

    const newRecord: ScoreRecord = {
      id: Date.now().toString(),
      date: testDate,
      testNumber: scoreHistory.length + 1,
      scores: { korean, math, english }
    };

    const updatedHistory = [...scoreHistory, newRecord];
    setScoreHistory(updatedHistory);
    localStorage.setItem('scoreHistory', JSON.stringify(updatedHistory));

    // 초기 점수로도 저장 (호환성)
    if (scoreHistory.length === 0) {
      localStorage.setItem('initialScores', JSON.stringify(scores));
    }

    setScores({ korean: '', math: '', english: '' });
    alert(`${newRecord.testNumber}회 시험 성적이 저장되었습니다!`);
  };

  const handleNext = () => {
    navigate('/dashboard');
  };

  const handleDeleteScore = (id: string) => {
    const updatedHistory = scoreHistory.filter(record => record.id !== id);
    const reindexedHistory = updatedHistory.map((record, index) => ({
      ...record,
      testNumber: index + 1
    }));
    setScoreHistory(reindexedHistory);
    localStorage.setItem('scoreHistory', JSON.stringify(reindexedHistory));
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 p-4 max-w-2xl mx-auto">
      {/* 최상단 - Know Yourself */}
      <div className="text-center mb-6 mt-4">
        <h1 className="text-2xl font-light tracking-widest text-purple-600">
          know yourself
        </h1>
      </div>

      {/* 상단 - 질문 */}
      <div className="mb-4">
        <h2 className="text-xl font-medium text-gray-800">
          Q 당신의 모의고사 성적은?
        </h2>
      </div>

      {/* 시험 날짜 입력 */}
      <div className="bg-white/80 backdrop-blur-sm rounded-xl shadow-lg border border-gray-200 p-4 mb-4">
        <Label htmlFor="testDate" className="text-base font-medium text-gray-800 mb-2 block">
          시험 날짜
        </Label>
        <Input
          id="testDate"
          type="date"
          value={testDate}
          onChange={(e) => setTestDate(e.target.value)}
          className="text-base h-10 bg-white border-gray-300 text-gray-800"
        />
      </div>

      {/* 성적 입력 영역 */}
      <div className="grid grid-cols-3 gap-3 mb-4">
        {/* 국어 */}
        <div className="bg-white/80 backdrop-blur-sm rounded-xl shadow-lg border border-purple-200 p-4">
          <Label htmlFor="korean" className="text-base font-medium text-gray-800 mb-2 block">
            국어
          </Label>
          <Input
            id="korean"
            type="number"
            placeholder="점수"
            value={scores.korean}
            onChange={(e) => handleScoreChange('korean', e.target.value)}
            className="text-base h-10 text-center bg-white border-gray-300 text-gray-800 placeholder:text-gray-400"
            min="0"
            max="100"
          />
        </div>

        {/* 영어 */}
        <div className="bg-white/80 backdrop-blur-sm rounded-xl shadow-lg border border-blue-200 p-4">
          <Label htmlFor="english" className="text-base font-medium text-gray-800 mb-2 block">
            영어
          </Label>
          <Input
            id="english"
            type="number"
            placeholder="점수"
            value={scores.english}
            onChange={(e) => handleScoreChange('english', e.target.value)}
            className="text-base h-10 text-center bg-white border-gray-300 text-gray-800 placeholder:text-gray-400"
            min="0"
            max="100"
          />
        </div>

        {/* 수학 */}
        <div className="bg-white/80 backdrop-blur-sm rounded-xl shadow-lg border border-green-200 p-4">
          <Label htmlFor="math" className="text-base font-medium text-gray-800 mb-2 block">
            수학
          </Label>
          <Input
            id="math"
            type="number"
            placeholder="점수"
            value={scores.math}
            onChange={(e) => handleScoreChange('math', e.target.value)}
            className="text-base h-10 text-center bg-white border-gray-300 text-gray-800 placeholder:text-gray-400"
            min="0"
            max="100"
          />
        </div>
      </div>

      {/* 추가 버튼 */}
      <Button
        onClick={handleAddScore}
        className="w-full h-12 text-base bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white shadow-lg mb-4"
      >
        성적 추가
      </Button>

      {/* 성적 목록 */}
      {scoreHistory.length > 0 && (
        <div className="bg-white/90 backdrop-blur-sm rounded-xl shadow-lg border border-gray-200 p-4 mb-4">
          <h3 className="text-lg font-semibold text-gray-800 mb-3">입력된 성적 목록</h3>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {scoreHistory.map((record) => (
              <div key={record.id} className="bg-gray-50 rounded-lg p-3 border border-gray-200 flex justify-between items-center">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-semibold text-purple-600">{record.testNumber}회</span>
                    <span className="text-xs text-gray-500">{record.date}</span>
                  </div>
                  <div className="flex gap-3 text-sm">
                    <span className="text-purple-600">국어: {record.scores.korean}</span>
                    <span className="text-blue-600">영어: {record.scores.english}</span>
                    <span className="text-green-600">수학: {record.scores.math}</span>
                  </div>
                </div>
                <Button
                  onClick={() => handleDeleteScore(record.id)}
                  variant="ghost"
                  size="sm"
                  className="text-red-500 hover:text-red-700 hover:bg-red-50"
                >
                  삭제
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 다음 버튼 */}
      <Button
        onClick={handleNext}
        className="w-full h-12 text-base bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600 text-white shadow-lg"
      >
        대시보드로 이동
      </Button>
    </div>
  );
}
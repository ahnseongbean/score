import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import { Input } from '../components/ui/input';
import { Button } from '../components/ui/button';
import { Upload, Sparkles, Heart, X, BarChart3, PlusCircle, Moon } from 'lucide-react';

interface SubjectData {
  level: number;
  exp: number;
  expToNext: number;
}

interface StudyData {
  korean: SubjectData;
  math: SubjectData;
  english: SubjectData;
}

interface TodayExpData {
  korean: number;
  math: number;
  english: number;
  date: string; // 날짜 추적
}

// 과목별 가중치
const SUBJECT_WEIGHTS = {
  korean: 1.5,
  math: 2.0,
  english: 0.8,
};

interface Item {
  id: string;
  name: string;
  hpRestore: number;
  icon: string;
}

const items: Item[] = [
  { id: 'coffee', name: '커피', hpRestore: 10, icon: '☕' },
  { id: 'energy', name: '에너지 드링크', hpRestore: 20, icon: '🥤' },
  { id: 'monster', name: '몬스터', hpRestore: 30, icon: '⚡' },
];

export default function MainDashboard() {
  const navigate = useNavigate();
  const [currentDate, setCurrentDate] = useState('');
  const [currentDay, setCurrentDay] = useState('');
  const [isSettingDday, setIsSettingDday] = useState(false);
  const [ddayDate, setDdayDate] = useState('');
  const [ddayCount, setDdayCount] = useState<number | null>(null);
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [gameDate, setGameDate] = useState<Date>(new Date()); // 게임 내 현재 날짜 추가
  
  const [studyData, setStudyData] = useState<StudyData>({
    korean: { level: 1, exp: 0, expToNext: 100 },
    math: { level: 1, exp: 0, expToNext: 100 },
    english: { level: 1, exp: 0, expToNext: 100 },
  });

  const [turnsUsed, setTurnsUsed] = useState(0);
  const [hp, setHp] = useState(100);
  const [showItemModal, setShowItemModal] = useState(false);

  const [todayExp, setTodayExp] = useState<TodayExpData>({
    korean: 0,
    math: 0,
    english: 0,
    date: new Date().toDateString(),
  });
  
  const [expPopup, setExpPopup] = useState<{ show: boolean; amount: number; subject: string }>({
    show: false,
    amount: 0,
    subject: '',
  });

  const [levelUpPopup, setLevelUpPopup] = useState<{ show: boolean; subject: string; level: number }>({
    show: false,
    subject: '',
    level: 0,
  });

  const maxTurns = 24;
  const maxHp = 100;

  // 현재 날짜와 요일 업데이트
  useEffect(() => {
    // 저장된 게임 날짜가 있으면 그것을 사용, 없으면 오늘 날짜로 시작
    const savedGameDate = localStorage.getItem('gameDate');
    let gameCurrentDate: Date;
    
    if (savedGameDate) {
      gameCurrentDate = new Date(savedGameDate);
    } else {
      gameCurrentDate = new Date();
      localStorage.setItem('gameDate', gameCurrentDate.toISOString());
    }
    
    setGameDate(gameCurrentDate);
    
    // 화면에 표시할 날짜 설정
    const year = gameCurrentDate.getFullYear();
    const month = String(gameCurrentDate.getMonth() + 1).padStart(2, '0');
    const date = String(gameCurrentDate.getDate()).padStart(2, '0');
    
    const days = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];
    const dayName = days[gameCurrentDate.getDay()];
    
    setCurrentDate(`${year}.${month}.${date}`);
    setCurrentDay(dayName);
  }, []);

  // 데이터 로드
  useEffect(() => {
    const savedDday = localStorage.getItem('ddayDate');
    if (savedDday) {
      setDdayDate(savedDday);
      calculateDday(savedDday);
    }
    
    const savedImage = localStorage.getItem('uploadedImage');
    if (savedImage) {
      setUploadedImage(savedImage);
    }

    const savedStudyData = localStorage.getItem('studyData');
    if (savedStudyData) {
      // 이미 저장된 학습 데이터가 있으면 그것을 사용
      setStudyData(JSON.parse(savedStudyData));
    } else {
      // 저장된 학습 데이터가 없으면 초기 성적을 기반으로 레벨 설정
      const initialScores = localStorage.getItem('initialScores');
      if (initialScores) {
        const scores = JSON.parse(initialScores);
        
        // 점수를 레벨로 변환 (점수 / 10, 최소 1레벨)
        const calculateInitialLevel = (score: string) => {
          const numScore = parseInt(score) || 0;
          return Math.max(1, Math.floor(numScore / 10));
        };
        
        // 레벨에 따른 expToNext 계산
        const calculateExpToNext = (level: number) => {
          let expToNext = 100;
          for (let i = 1; i < level; i++) {
            expToNext = Math.floor(expToNext * 1.2);
          }
          return expToNext;
        };
        
        const initialStudyData = {
          korean: {
            level: calculateInitialLevel(scores.korean),
            exp: 0,
            expToNext: calculateExpToNext(calculateInitialLevel(scores.korean)),
          },
          english: {
            level: calculateInitialLevel(scores.english),
            exp: 0,
            expToNext: calculateExpToNext(calculateInitialLevel(scores.english)),
          },
          math: {
            level: calculateInitialLevel(scores.math),
            exp: 0,
            expToNext: calculateExpToNext(calculateInitialLevel(scores.math)),
          },
        };
        
        setStudyData(initialStudyData);
        localStorage.setItem('studyData', JSON.stringify(initialStudyData));
      }
    }

    const savedHp = localStorage.getItem('hp');
    if (savedHp) {
      setHp(parseInt(savedHp));
    }

    // 오늘 얻은 경험치 불러오기
    const savedTodayExp = localStorage.getItem('todayExp');
    const today = new Date().toDateString();

    if (savedTodayExp) {
      const parsed = JSON.parse(savedTodayExp);
      // 날짜가 같으면 불러오고, 다르면 초기화
      if (parsed.date === today) {
        setTodayExp(parsed);
      } else {
        const newTodayExp = {
          korean: 0,
          math: 0,
          english: 0,
          date: today,
        };
        setTodayExp(newTodayExp);
        localStorage.setItem('todayExp', JSON.stringify(newTodayExp));
      }
    }

    // 턴 리셋 체크
    const savedTurns = localStorage.getItem('turnsUsed');
    const savedTurnDate = localStorage.getItem('turnDate');

    if (savedTurnDate === today && savedTurns) {
      setTurnsUsed(parseInt(savedTurns));
    } else {
      // 날짜가 바뀌면 턴 리셋 및 오늘 경험치 초기화
      setTurnsUsed(0);
      localStorage.setItem('turnDate', today);
      localStorage.setItem('turnsUsed', '0');

      const newTodayExp = {
        korean: 0,
        math: 0,
        english: 0,
        date: today,
      };
      setTodayExp(newTodayExp);
      localStorage.setItem('todayExp', JSON.stringify(newTodayExp));
    }
  }, []);

  const calculateDday = (targetDate: string) => {
    // 게임 내 현재 날짜를 기준으로 계산
    const savedGameDate = localStorage.getItem('gameDate');
    const today = savedGameDate ? new Date(savedGameDate) : new Date();
    today.setHours(0, 0, 0, 0);
    
    const target = new Date(targetDate);
    target.setHours(0, 0, 0, 0);
    
    const diffTime = target.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    setDdayCount(diffDays);
  };

  const handleSaveDday = () => {
    if (ddayDate) {
      localStorage.setItem('ddayDate', ddayDate);
      calculateDday(ddayDate);
      setIsSettingDday(false);
    }
  };

  const getDdayDisplay = () => {
    if (ddayCount === null) return null;
    if (ddayCount === 0) return 'D-day';
    if (ddayCount > 0) return `D-${ddayCount}`;
    return `D+${Math.abs(ddayCount)}`;
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const imageData = reader.result as string;
        setUploadedImage(imageData);
        localStorage.setItem('uploadedImage', imageData);
      };
      reader.readAsDataURL(file);
    }
  };

  const getTotalExp = () => {
    return studyData.korean.exp + studyData.math.exp + studyData.english.exp;
  };

  const getLevel = () => {
    // 오늘 얻은 경험치에 가중치를 적용해서 총 레벨 계산
    const weightedExp =
      todayExp.korean * SUBJECT_WEIGHTS.korean +
      todayExp.math * SUBJECT_WEIGHTS.math +
      todayExp.english * SUBJECT_WEIGHTS.english;

    return Math.floor(weightedExp / 10);
  };

  const handleSubjectClick = (subject: keyof StudyData) => {
    if (turnsUsed >= maxTurns) {
      alert('오늘의 모든 턴을 사용했습니다!');
      return;
    }

    // 체력에 따라 EXP 획득량 결정
    let expGained = 20;
    let newHp = hp;
    
    if (hp >= 10) {
      // 체력이 충분하면 10 감소하고 20 EXP 획득
      newHp = hp - 10;
      expGained = 20;
    } else {
      // 체력이 부족하면 감소 없이 10 EXP만 획득
      expGained = 10;
    }
    
    setHp(newHp);
    localStorage.setItem('hp', newHp.toString());

    // 오늘 얻은 경험치 업데이트
    const newTodayExp = { ...todayExp };
    newTodayExp[subject] += expGained;
    setTodayExp(newTodayExp);
    localStorage.setItem('todayExp', JSON.stringify(newTodayExp));

    const newStudyData = { ...studyData };
    let currentSubject = { ...newStudyData[subject] };
    
    currentSubject.exp += expGained;
    
    // 레벨업 체크
    let leveledUp = false;
    while (currentSubject.exp >= currentSubject.expToNext) {
      currentSubject.exp -= currentSubject.expToNext;
      currentSubject.level += 1;
      currentSubject.expToNext = Math.floor(currentSubject.expToNext * 1.2);
      leveledUp = true;
    }
    
    newStudyData[subject] = currentSubject;
    setStudyData(newStudyData);
    localStorage.setItem('studyData', JSON.stringify(newStudyData));
    
    // 턴 증가
    const newTurns = turnsUsed + 1;
    setTurnsUsed(newTurns);
    localStorage.setItem('turnsUsed', newTurns.toString());
    
    // 24턴을 모두 사용한 경우 자동 리셋 (다음 날로 넘어가기)
    if (newTurns >= maxTurns) {
      setTimeout(() => {
        // 턴과 체력을 초기화
        setTurnsUsed(0);
        setHp(maxHp);
        localStorage.setItem('turnsUsed', '0');
        localStorage.setItem('hp', maxHp.toString());

        // 오늘 얻은 경험치 초기화
        const nextDayDate = new Date();
        nextDayDate.setDate(nextDayDate.getDate() + 1);
        const resetTodayExp = {
          korean: 0,
          math: 0,
          english: 0,
          date: nextDayDate.toDateString(),
        };
        setTodayExp(resetTodayExp);
        localStorage.setItem('todayExp', JSON.stringify(resetTodayExp));

        // 게임 내 날짜를 하루 증가
        const savedGameDate = localStorage.getItem('gameDate');
        const nextDay = savedGameDate ? new Date(savedGameDate) : new Date();
        nextDay.setDate(nextDay.getDate() + 1);
        localStorage.setItem('gameDate', nextDay.toISOString());
        localStorage.setItem('turnDate', nextDay.toDateString());
        
        // gameDate state 업데이트
        setGameDate(nextDay);
        
        // 화면에 표시되는 날짜도 업데이트
        const year = nextDay.getFullYear();
        const month = String(nextDay.getMonth() + 1).padStart(2, '0');
        const date = String(nextDay.getDate()).padStart(2, '0');
        const days = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];
        const dayName = days[nextDay.getDay()];
        
        setCurrentDate(`${year}.${month}.${date}`);
        setCurrentDay(dayName);
        
        // D-day가 설정되어 있으면 다시 계산
        if (ddayDate) {
          calculateDday(ddayDate);
        }
        
        alert('24턴을 모두 사용했습니다! 다음 날로 넘어갑니다.');
      }, 500);
    }
    
    // EXP 팝업
    setExpPopup({ show: true, amount: expGained, subject });
    setTimeout(() => setExpPopup({ show: false, amount: 0, subject: '' }), 2000);
    
    // 레벨업 팝업
    if (leveledUp) {
      setLevelUpPopup({ show: true, subject, level: currentSubject.level });
      setTimeout(() => setLevelUpPopup({ show: false, subject: '', level: 0 }), 3000);
    }
  };

  const handleItemUse = (item: Item) => {
    const newHp = Math.min(hp + item.hpRestore, maxHp);
    setHp(newHp);
    localStorage.setItem('hp', newHp.toString());
    setShowItemModal(false);
  };

  const handleSleep = () => {
    // 턴과 체력을 초기화하고 다음 날로 넘어가기
    setTurnsUsed(0);
    setHp(maxHp);
    localStorage.setItem('turnsUsed', '0');
    localStorage.setItem('hp', maxHp.toString());

    // 오늘 얻은 경험치 초기화
    const nextDayDate = new Date();
    nextDayDate.setDate(nextDayDate.getDate() + 1);
    const resetTodayExp = {
      korean: 0,
      math: 0,
      english: 0,
      date: nextDayDate.toDateString(),
    };
    setTodayExp(resetTodayExp);
    localStorage.setItem('todayExp', JSON.stringify(resetTodayExp));

    // 게임 내 날짜를 하루 증가
    const savedGameDate = localStorage.getItem('gameDate');
    const nextDay = savedGameDate ? new Date(savedGameDate) : new Date();
    nextDay.setDate(nextDay.getDate() + 1);
    localStorage.setItem('gameDate', nextDay.toISOString());
    localStorage.setItem('turnDate', nextDay.toDateString());

    // gameDate state 업데이트
    setGameDate(nextDay);

    // 화면에 표시되는 날짜도 업데이트
    const year = nextDay.getFullYear();
    const month = String(nextDay.getMonth() + 1).padStart(2, '0');
    const date = String(nextDay.getDate()).padStart(2, '0');
    const days = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];
    const dayName = days[nextDay.getDay()];

    setCurrentDate(`${year}.${month}.${date}`);
    setCurrentDay(dayName);

    // D-day가 설정되어 있으면 다시 계산
    if (ddayDate) {
      calculateDday(ddayDate);
    }

    alert('잠을 자고 다음 날이 되었습니다! 체력이 모두 회복되었습니다.');
  };

  const getSubjectColor = (subject: string) => {
    const colors = {
      korean: 'purple',
      math: 'green',
      english: 'blue',
    };
    return colors[subject as keyof typeof colors] || 'purple';
  };

  const getSubjectName = (subject: string) => {
    const names = {
      korean: '국어',
      math: '수학',
      english: '영어',
    };
    return names[subject as keyof typeof names] || subject;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 p-4 max-w-md mx-auto relative overflow-hidden">
      {/* 배경 장식 */}
      <div className="absolute inset-0 opacity-20">
        <div className="absolute top-20 left-10 w-32 h-32 bg-purple-300 rounded-full filter blur-3xl"></div>
        <div className="absolute bottom-40 right-10 w-40 h-40 bg-blue-300 rounded-full filter blur-3xl"></div>
      </div>

      <div className="relative z-10">
        {/* 상단 영역 */}
        <div className="flex justify-between items-start mb-6 mt-4">
          {/* 좌측 - 현재 날짜 */}
          <div>
            <p className="text-xs text-gray-500 mb-1">현재 날짜</p>
            <div className="text-base font-semibold text-gray-800">
              {currentDate}
            </div>
            <div className="text-sm text-gray-600">
              {currentDay}
            </div>
          </div>

          {/* 우측 - D-day */}
          <div>
            <p className="text-xs text-gray-500 mb-1">D-day</p>
            
            {!isSettingDday && ddayCount === null && (
              <div
                onClick={() => setIsSettingDday(true)}
                className="bg-white rounded-lg shadow-lg px-4 py-2 cursor-pointer hover:shadow-xl transition-all border border-gray-200"
              >
                <p className="text-xs text-gray-600 whitespace-nowrap">설정하기</p>
              </div>
            )}

            {!isSettingDday && ddayCount !== null && (
              <div
                onClick={() => setIsSettingDday(true)}
                className="bg-gradient-to-br from-purple-500 to-blue-500 rounded-lg shadow-lg px-4 py-2 cursor-pointer hover:shadow-xl transition-all"
              >
                <p className="text-2xl font-bold text-white">
                  {getDdayDisplay()}
                </p>
              </div>
            )}

            {isSettingDday && (
              <div className="bg-white rounded-lg shadow-lg p-3 space-y-2 min-w-[160px] border border-gray-200">
                <Input
                  type="date"
                  value={ddayDate}
                  onChange={(e) => setDdayDate(e.target.value)}
                  className="text-sm bg-white border-gray-300 text-gray-800"
                />
                <div className="flex gap-2">
                  <Button
                    onClick={handleSaveDday}
                    className="flex-1 text-xs h-7 bg-purple-500 hover:bg-purple-600"
                  >
                    저장
                  </Button>
                  <Button
                    onClick={() => setIsSettingDday(false)}
                    variant="outline"
                    className="text-xs h-7 bg-white border-gray-300 text-gray-800 hover:bg-gray-100"
                  >
                    취소
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 중앙 상단 - 사진 영역 */}
        <div className="flex justify-center mb-6">
          <div className="relative">
            <input
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              className="hidden"
              id="profile-upload"
            />
            <label htmlFor="profile-upload" className="cursor-pointer block">
              {!uploadedImage ? (
                <div className="w-48 h-48 rounded-full bg-white border-4 border-purple-400 flex flex-col items-center justify-center hover:border-purple-500 transition-all shadow-xl">
                  <Upload className="w-12 h-12 text-gray-400 mb-2" />
                  <p className="text-sm text-gray-500">사진 업로드</p>
                </div>
              ) : (
                <div className="w-48 h-48 rounded-full border-4 border-purple-500 shadow-xl overflow-hidden">
                  <img
                    src={uploadedImage}
                    alt="Profile"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
            </label>
            
            {/* 왼쪽 상단에 총 EXP 표시 */}
            <div className="absolute -top-2 -left-2 bg-gradient-to-br from-yellow-400 to-orange-400 text-white px-3 py-1 rounded-full shadow-lg text-xs font-bold">
              {getTotalExp()} EXP
            </div>

            {/* 오른쪽 상단에 Level 표시 */}
            <div className="absolute -top-2 -right-2 bg-gradient-to-br from-purple-500 to-pink-500 text-white px-3 py-1 rounded-full shadow-lg text-xs font-bold">
              Lv.{getLevel()}
            </div>
          </div>
        </div>

        {/* 턴 표시 (24칸) */}
        <div className="mb-4">
          <div className="flex gap-1 mb-2">
            {Array.from({ length: maxTurns }).map((_, index) => (
              <div
                key={index}
                className={`flex-1 h-3 rounded-sm transition-all ${
                  index < turnsUsed
                    ? 'bg-gradient-to-r from-purple-500 to-blue-500'
                    : 'bg-gray-200'
                }`}
              />
            ))}
          </div>
          <p className="text-xs text-gray-600 text-center">
            {turnsUsed} / {maxTurns} 턴 사용
          </p>
        </div>

        {/* 체력바 */}
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-1">
            <Heart className="w-4 h-4 text-red-500" />
            <span className="text-sm text-gray-700 font-medium">체력</span>
            <span className="text-sm text-gray-600">{hp} / {maxHp}</span>
          </div>
          <div className="relative w-full h-4 bg-gray-200 rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-gradient-to-r from-red-400 to-pink-500"
              initial={{ width: 0 }}
              animate={{ width: `${(hp / maxHp) * 100}%` }}
              transition={{ duration: 0.5 }}
            />
          </div>
        </div>

        {/* 행동 선택 영역 */}
        <div className="mb-6">
          <div className="grid grid-cols-2 gap-3 mb-3">
            <button
              onClick={() => handleSubjectClick('korean')}
              disabled={turnsUsed >= maxTurns}
              className="bg-white/90 backdrop-blur-sm rounded-xl p-6 border border-purple-200 shadow-lg hover:shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <p className="text-2xl mb-2">📚</p>
              <p className="text-lg font-medium text-gray-800">국어</p>
            </button>

            <button
              onClick={() => handleSubjectClick('english')}
              disabled={turnsUsed >= maxTurns}
              className="bg-white/90 backdrop-blur-sm rounded-xl p-6 border border-blue-200 shadow-lg hover:shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <p className="text-2xl mb-2">🗣️</p>
              <p className="text-lg font-medium text-gray-800">영어</p>
            </button>

            <button
              onClick={() => handleSubjectClick('math')}
              disabled={turnsUsed >= maxTurns}
              className="bg-white/90 backdrop-blur-sm rounded-xl p-6 border border-green-200 shadow-lg hover:shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <p className="text-2xl mb-2">🔢</p>
              <p className="text-lg font-medium text-gray-800">수학</p>
            </button>

            <button
              onClick={() => setShowItemModal(true)}
              className="bg-white/90 backdrop-blur-sm rounded-xl p-6 border border-yellow-200 shadow-lg hover:shadow-xl transition-all"
            >
              <p className="text-2xl mb-2">🎒</p>
              <p className="text-lg font-medium text-gray-800">아이템</p>
            </button>
          </div>

          {/* 잠자기 버튼 (가로로 길게) */}
          <button
            onClick={handleSleep}
            className="w-full bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 rounded-xl p-5 shadow-lg hover:shadow-xl transition-all border border-indigo-300"
          >
            <div className="flex items-center justify-center gap-3">
              <Moon className="w-6 h-6 text-white" />
              <p className="text-lg font-bold text-white">잠자기 (다음 날로 이동)</p>
            </div>
          </button>
        </div>

        {/* 과목별 레벨 */}
        <div className="bg-white/90 backdrop-blur-sm rounded-xl p-5 border border-gray-200 shadow-lg">
          <div className="space-y-3">
            <h3 className="text-gray-800 font-medium mb-3">과목별 레벨</h3>
            {Object.entries(studyData).map(([subject, data]) => {
              const color = getSubjectColor(subject);
              const percentage = (data.exp / data.expToNext) * 100;

              return (
                <motion.div
                  key={subject}
                  className="bg-gray-50 rounded-lg p-3 border border-gray-200"
                  whileHover={{ scale: 1.02 }}
                  transition={{ duration: 0.2 }}
                >
                  <div className="flex justify-between items-center mb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-gray-800 font-medium">{getSubjectName(subject)}</span>
                      <span className={`text-${color}-600 font-bold text-sm`}>
                        Lv.{data.level}
                      </span>
                    </div>
                    <span className="text-gray-600 text-sm">
                      {data.exp} / {data.expToNext}
                    </span>
                  </div>

                  <div className="relative w-full h-3 bg-gray-200 rounded-full overflow-hidden">
                    <motion.div
                      className={`h-full bg-gradient-to-r ${
                        color === 'purple' ? 'from-purple-400 to-purple-600' :
                        color === 'green' ? 'from-green-400 to-green-600' :
                        'from-blue-400 to-blue-600'
                      }`}
                      initial={{ width: 0 }}
                      animate={{ width: `${percentage}%` }}
                      transition={{ duration: 0.5, ease: 'easeOut' }}
                    />
                  </div>
                </motion.div>
              );
            })}

            {/* 버튼 영역 */}
            <div className="grid grid-cols-2 gap-3 mt-4">
              <Button
                onClick={() => navigate('/')}
                className="w-full bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white font-medium py-3 rounded-lg shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2"
              >
                <PlusCircle className="w-5 h-5" />
                성적 추가
              </Button>
              <Button
                onClick={() => navigate('/graph')}
                className="w-full bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 text-white font-medium py-3 rounded-lg shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2"
              >
                <BarChart3 className="w-5 h-5" />
                성적 분석
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* 아이템 모달 */}
      <AnimatePresence>
        {showItemModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
            onClick={() => setShowItemModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-2xl"
            >
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-xl font-bold text-gray-800">아이템</h3>
                <button
                  onClick={() => setShowItemModal(false)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="space-y-3">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="bg-gray-50 rounded-lg p-4 border border-gray-200 flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-3xl">{item.icon}</span>
                      <div>
                        <p className="font-medium text-gray-800">{item.name}</p>
                        <p className="text-sm text-gray-600">체력 +{item.hpRestore}</p>
                      </div>
                    </div>
                    <Button
                      onClick={() => handleItemUse(item)}
                      disabled={hp >= maxHp}
                      className="bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 disabled:opacity-50"
                      size="sm"
                    >
                      사용
                    </Button>
                  </div>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* EXP 획득 팝업 */}
      <AnimatePresence>
        {expPopup.show && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -50, scale: 0.8 }}
            className="fixed top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-50"
          >
            <div className="bg-gradient-to-r from-yellow-400 to-orange-400 text-white px-8 py-4 rounded-2xl shadow-2xl text-center">
              <p className="text-3xl font-bold">+{expPopup.amount} EXP</p>
              <p className="text-sm mt-1">{getSubjectName(expPopup.subject)}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 레벨업 팝업 */}
      <AnimatePresence>
        {levelUpPopup.show && (
          <motion.div
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.5 }}
            className="fixed top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-50"
          >
            <motion.div
              animate={{
                boxShadow: [
                  '0 0 20px rgba(168, 85, 247, 0.5)',
                  '0 0 60px rgba(168, 85, 247, 0.8)',
                  '0 0 20px rgba(168, 85, 247, 0.5)',
                ],
              }}
              transition={{ duration: 1, repeat: Infinity }}
              className="bg-gradient-to-br from-purple-500 to-pink-500 text-white px-10 py-6 rounded-2xl text-center"
            >
              <Sparkles className="w-12 h-12 mx-auto mb-2 text-yellow-300" />
              <p className="text-4xl font-bold mb-2">LEVEL UP!</p>
              <p className="text-xl">{getSubjectName(levelUpPopup.subject)}</p>
              <p className="text-3xl font-bold mt-1">Lv.{levelUpPopup.level}</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
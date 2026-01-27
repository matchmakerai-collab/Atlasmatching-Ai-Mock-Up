import React from 'react';
import { Job } from '../types';
import { MapPin, Clock, DollarSign, ChevronRight, Sparkles, Zap } from 'lucide-react';
import { Link } from 'react-router-dom';

interface JobCardProps {
  job: Job;
}

const JobCard: React.FC<JobCardProps> = ({ job }) => {
  const isNew = job.isNew;

  return (
    <Link 
      to={`/job/${job.id}`}
      className={`block bg-white border border-midnight-200 rounded-2xl p-6 hover:shadow-xl hover:shadow-midnight-900/5 transition-all duration-300 group relative overflow-hidden ${
        isNew ? 'ring-1 ring-amber-500/20' : ''
      }`}
    >
      {isNew && (
        <div className="absolute top-0 left-0 w-1.5 h-full bg-amber-500" />
      )}
      
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div className="flex-grow">
          <div className="flex items-center gap-3 mb-2">
            <h3 className="text-xl font-black text-midnight-900 group-hover:text-emerald-600 transition-colors tracking-tight">
              {job.title}
            </h3>
            {isNew && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-black bg-amber-500 text-white uppercase tracking-widest">
                <Zap className="w-2.5 h-2.5 mr-1" /> New
              </span>
            )}
          </div>
          <p className="text-xs text-midnight-400 font-bold uppercase tracking-widest mb-4">{job.company}</p>
          
          <div className="flex flex-wrap gap-5 text-xs text-midnight-800 font-medium">
            <div className="flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 text-midnight-300" />
              {job.location}
            </div>
            <div className="flex items-center gap-2">
              <Clock className="w-3.5 h-3.5 text-midnight-300" />
              {job.type}
            </div>
            <div className="flex items-center gap-2 text-emerald-600 font-black">
              <DollarSign className="w-3.5 h-3.5" />
              {job.payRate}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 px-4 py-2.5 bg-midnight-950 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-midnight-900/20 whitespace-nowrap">
           <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
           <span>Neural Match Ready</span>
        </div>
      </div>

      <div className="mt-6 pt-5 border-t border-midnight-50 flex flex-wrap gap-2">
        {job.skills.map((skill, index) => (
          <span key={index} className="px-3 py-1 bg-midnight-50 text-midnight-800 text-[10px] font-bold rounded-full uppercase tracking-tighter">
            {skill}
          </span>
        ))}
      </div>

      <div className="absolute right-4 bottom-4 opacity-0 group-hover:opacity-100 transition-all translate-x-2 group-hover:translate-x-0">
        <div className="w-8 h-8 rounded-full bg-emerald-50 flex items-center justify-center">
          <ChevronRight className="w-4 h-4 text-emerald-600" />
        </div>
      </div>
    </Link>
  );
};

export default JobCard;